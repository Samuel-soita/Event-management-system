import { createHmac, randomUUID } from "node:crypto";
import type { CookieOptions, Request, Response } from "express";
import type { User } from "../../generated/prisma/client.js";
import { config } from "../../config.js";
import { prisma } from "../../lib/prisma.js";
import { randomToken, signAccessToken } from "../../lib/security.js";
import { unauthorized } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";

export const REFRESH_COOKIE = "eh_refresh";
/** A rotated token presented again within this window is a concurrent refresh (two tabs), not theft. */
const REUSE_GRACE_MS = 30_000;

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: config.COOKIE_SECURE,
  sameSite: "strict",
  path: "/api/auth",
  maxAge: config.REFRESH_TOKEN_TTL_DAYS * 24 * 3600 * 1000,
});

const hashRefreshToken = (token: string) => createHmac("sha256", config.JWT_REFRESH_SECRET).update(token).digest("hex");

export async function issueSession(res: Response, user: Pick<User, "id" | "role">, familyId: string = randomUUID()): Promise<string> {
  const token = randomToken();
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      familyId,
      tokenHash: hashRefreshToken(token),
      expiresAt: new Date(Date.now() + config.REFRESH_TOKEN_TTL_DAYS * 24 * 3600 * 1000),
    },
  });
  res.cookie(REFRESH_COOKIE, token, cookieOptions());
  return signAccessToken({ sub: user.id, role: user.role });
}

export function clearSessionCookie(res: Response): void {
  const { maxAge: _maxAge, ...opts } = cookieOptions();
  res.clearCookie(REFRESH_COOKIE, opts);
}

function readRefreshCookie(req: Request): string | undefined {
  const value: unknown = (req.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Rotates the refresh token. Returns the user and a new access token, or throws 401. */
export async function rotateSession(req: Request, res: Response): Promise<{ user: User; accessToken: string }> {
  const token = readRefreshCookie(req);
  if (!token) throw unauthorized("No active session");

  const record = await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(token) }, include: { user: true } });
  const fail = (message: string) => {
    clearSessionCookie(res);
    return unauthorized(message);
  };

  if (!record) throw fail("Session not found");
  if (record.expiresAt <= new Date()) throw fail("Session expired");
  if (!record.user.isActive) throw fail("Account not available");

  if (record.revokedAt) throw fail("Session expired");

  if (record.rotatedAt) {
    if (Date.now() - record.rotatedAt.getTime() > REUSE_GRACE_MS) {
      // A long-rotated token came back: assume it was stolen and end every session descended from it.
      await prisma.refreshToken.updateMany({ where: { familyId: record.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      logger.warn({ userId: record.userId }, "refresh token reuse detected; session family revoked");
      throw fail("Session expired");
    }
  } else {
    // Conditional update: of two simultaneous refreshes only one rotates; the other takes the grace path.
    await prisma.refreshToken.updateMany({ where: { id: record.id, rotatedAt: null }, data: { rotatedAt: new Date() } });
  }

  const accessToken = await issueSession(res, record.user, record.familyId);
  return { user: record.user, accessToken };
}

export async function revokeCurrentSession(req: Request): Promise<void> {
  const token = readRefreshCookie(req);
  if (!token) return;
  const record = await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(token) } });
  if (!record) return;
  await prisma.refreshToken.updateMany({ where: { familyId: record.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
}
