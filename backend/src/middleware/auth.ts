import type { NextFunction, Request, Response } from "express";
import type { Role } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { verifyAccessToken } from "../lib/security.js";
import { forbidden, unauthorized } from "../lib/errors.js";

/**
 * Reads a Bearer token if present. Invalid or expired tokens are rejected with 401
 * so the client knows to refresh; a missing token simply leaves req.user unset.
 * The user is reloaded on every request so role changes and deactivation apply immediately.
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header) return next();
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw unauthorized("Malformed Authorization header");
  const payload = verifyAccessToken(token);
  if (!payload) throw unauthorized("Session expired or invalid");
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, email: true, name: true, isActive: true },
  });
  if (!user || !user.isActive) throw unauthorized("Account not available");
  req.user = { id: user.id, role: user.role, email: user.email, name: user.name };
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) throw unauthorized();
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden();
    next();
  };
}

/** Narrowing helper for handlers mounted behind requireAuth. */
export function currentUser(req: Request): NonNullable<Request["user"]> {
  if (!req.user) throw unauthorized();
  return req.user;
}
