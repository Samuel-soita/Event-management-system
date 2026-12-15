import { Router } from "express";
import { z } from "zod";
import { config } from "../../config.js";
import { prisma } from "../../lib/prisma.js";
import { burnPasswordCheck, hashPassword, randomToken, sha256, verifyPassword } from "../../lib/security.js";
import { badRequest, conflict, unauthorized } from "../../lib/errors.js";
import { emailSchema, nameSchema, passwordSchema } from "../../lib/validation.js";
import { loginLimiter, passwordResetLimiter, registerLimiter } from "../../middleware/rateLimit.js";
import { enqueue } from "../../jobs/queue.js";
import { serializeUser } from "../users/serialize.js";
import { clearSessionCookie, issueSession, revokeAllSessions, revokeCurrentSession, rotateSession } from "./session.js";

export const authRouter = Router();

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  // Self-service accounts can attend or organise. Admin is only ever granted by another admin.
  accountType: z.enum(["USER", "ORGANIZER"]).default("USER"),
});

authRouter.post("/register", registerLimiter, async (req, res) => {
  const body = registerSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) throw conflict("An account with this email already exists");

  const user = await prisma.user.create({
    data: { name: body.name, email: body.email, passwordHash: await hashPassword(body.password), role: body.accountType },
  });
  const accessToken = await issueSession(res, user);
  res.status(201).json({ user: serializeUser(user), accessToken });
});

const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Password is required").max(128) });

authRouter.post("/login", loginLimiter, async (req, res) => {
  const body = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  const valid = user ? await verifyPassword(body.password, user.passwordHash) : await burnPasswordCheck(body.password);
  if (!user || !valid) throw unauthorized("Incorrect email or password");
  if (!user.isActive) throw unauthorized("This account has been deactivated. Contact support.");

  const accessToken = await issueSession(res, user);
  res.json({ user: serializeUser(user), accessToken });
});

authRouter.post("/refresh", async (req, res) => {
  const { user, accessToken } = await rotateSession(req, res);
  res.json({ user: serializeUser(user), accessToken });
});

authRouter.post("/logout", async (req, res) => {
  await revokeCurrentSession(req);
  clearSessionCookie(res);
  res.status(204).end();
});

authRouter.post("/forgot-password", passwordResetLimiter, async (req, res) => {
  const { email } = z.object({ email: emailSchema }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (user?.isActive) {
    const token = randomToken(32);
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
    });
    await enqueue([
      {
        kind: "raw-email",
        to: user.email,
        subject: "Reset your EventHub password",
        heading: "Reset your password",
        paragraphs: [
          `Hi ${user.name}, we received a request to reset your password.`,
          "This link expires in one hour. If you did not ask for this, you can ignore this email.",
        ],
        cta: { label: "Choose a new password", url: `${config.APP_URL}/reset-password?token=${encodeURIComponent(token)}` },
      },
    ]);
  }
  // Same answer whether or not the account exists, so this endpoint cannot be used to discover emails.
  res.status(202).json({ message: "If an account exists for that email, a reset link is on its way." });
});

const resetSchema = z.object({ token: z.string().min(10, "Reset link is invalid").max(200), password: passwordSchema });

authRouter.post("/reset-password", async (req, res) => {
  const body = resetSchema.parse(req.body);
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(body.token) } });
  if (!record || record.usedAt || record.expiresAt <= new Date()) {
    throw badRequest("This reset link is invalid or has expired. Request a new one.");
  }
  const passwordHash = await hashPassword(body.password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  await revokeAllSessions(record.userId);
  res.status(204).end();
});
