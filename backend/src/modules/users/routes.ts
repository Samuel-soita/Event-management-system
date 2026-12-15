import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { hashPassword, verifyPassword } from "../../lib/security.js";
import { conflict, notFound, unauthorized } from "../../lib/errors.js";
import { emailSchema, nameSchema, passwordSchema } from "../../lib/validation.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { clearSessionCookie, issueSession, revokeAllSessions } from "../auth/session.js";
import { serializeUser } from "./serialize.js";

export const usersRouter = Router();
usersRouter.use(requireAuth);

usersRouter.get("/me", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: currentUser(req).id } });
  if (!user) throw notFound("User not found");
  res.json({ user: serializeUser(user) });
});

const updateSchema = z
  .object({ name: nameSchema.optional(), email: emailSchema.optional() })
  .refine((v) => v.name !== undefined || v.email !== undefined, "Provide a name or email to update");

usersRouter.patch("/me", async (req, res) => {
  const body = updateSchema.parse(req.body);
  const me = currentUser(req);
  if (body.email && body.email !== me.email) {
    const taken = await prisma.user.findUnique({ where: { email: body.email } });
    if (taken) throw conflict("An account with this email already exists");
  }
  const user = await prisma.user.update({ where: { id: me.id }, data: body });
  res.json({ user: serializeUser(user) });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
});

usersRouter.post("/me/password", async (req, res) => {
  const body = changePasswordSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: currentUser(req).id } });
  if (!user) throw notFound("User not found");
  if (!(await verifyPassword(body.currentPassword, user.passwordHash))) {
    throw unauthorized("Current password is incorrect");
  }
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.newPassword) } });
  // Sign out every other device, then give this one a fresh session.
  await revokeAllSessions(user.id);
  const accessToken = await issueSession(res, user);
  res.json({ accessToken });
});

usersRouter.delete("/me", async (req, res) => {
  const { password } = z.object({ password: z.string().min(1, "Password is required") }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: currentUser(req).id } });
  if (!user) throw notFound("User not found");
  if (!(await verifyPassword(password, user.passwordHash))) throw unauthorized("Password is incorrect");

  const organized = await prisma.event.count({ where: { organizerId: user.id } });
  if (organized > 0) {
    throw conflict(
      `You organise ${organized} event${organized === 1 ? "" : "s"}. Delete ${organized === 1 ? "it" : "them"} before closing your account.`,
    );
  }
  if (user.role === "ADMIN" && (await prisma.user.count({ where: { role: "ADMIN", isActive: true } })) <= 1) {
    throw conflict("You are the only administrator. Make someone else an admin before closing your account.");
  }

  await prisma.user.delete({ where: { id: user.id } });
  clearSessionCookie(res);
  res.status(204).end();
});
