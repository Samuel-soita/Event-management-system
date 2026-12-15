import { Router } from "express";
import { z } from "zod";
import type { Notification, Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { notFound } from "../../lib/errors.js";
import { parseId, toPage } from "../../lib/validation.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

const serialize = (n: Notification) => ({
  id: n.id,
  type: n.type,
  title: n.title,
  body: n.body,
  link: n.link,
  readAt: n.readAt?.toISOString() ?? null,
  createdAt: n.createdAt.toISOString(),
});

const listQuery = z.object({
  unreadOnly: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

notificationsRouter.get("/", async (req, res) => {
  const user = currentUser(req);
  const q = listQuery.parse(req.query);
  const where: Prisma.NotificationWhereInput = { userId: user.id, ...(q.unreadOnly ? { readAt: null } : {}) };
  const [items, total, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  res.json({ ...toPage(items.map(serialize), total, q.page, q.pageSize), unreadCount });
});

notificationsRouter.get("/unread-count", async (req, res) => {
  const unreadCount = await prisma.notification.count({ where: { userId: currentUser(req).id, readAt: null } });
  res.json({ unreadCount });
});

notificationsRouter.post("/read-all", async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: currentUser(req).id, readAt: null }, data: { readAt: new Date() } });
  res.status(204).end();
});

notificationsRouter.post("/:id/read", async (req, res) => {
  const id = parseId(req.params["id"], "Notification");
  const user = currentUser(req);
  const existing = await prisma.notification.findFirst({ where: { id, userId: user.id } });
  if (!existing) throw notFound("Notification not found");
  const updated = existing.readAt ? existing : await prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
  res.json({ notification: serialize(updated) });
});

notificationsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params["id"], "Notification");
  const { count } = await prisma.notification.deleteMany({ where: { id, userId: currentUser(req).id } });
  if (count === 0) throw notFound("Notification not found");
  res.status(204).end();
});
