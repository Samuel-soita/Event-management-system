import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "../../generated/prisma/client.js";
import { Role } from "../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { parseId, toPage } from "../../lib/validation.js";
import { currentUser, requireRole } from "../../middleware/auth.js";
import { notify } from "../notifications/notify.js";
import { revokeAllSessions } from "../auth/session.js";
import { serializeUser } from "../users/serialize.js";

export const adminRouter = Router();
adminRouter.use(requireRole("ADMIN"));

adminRouter.get("/stats", async (_req, res) => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);
  const [usersByRole, eventsByStatus, upcomingEvents, confirmed, checkedIn, newUsers, newRegistrations, topEvents] =
    await prisma.$transaction([
      prisma.user.groupBy({ by: ["role"], orderBy: { role: "asc" }, _count: { _all: true } }),
      prisma.event.groupBy({ by: ["status"], orderBy: { status: "asc" }, _count: { _all: true } }),
      prisma.event.count({ where: { status: "PUBLISHED", endsAt: { gte: now } } }),
      prisma.registration.count({ where: { status: "CONFIRMED" } }),
      prisma.registration.count({ where: { status: "CONFIRMED", checkedInAt: { not: null } } }),
      prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.registration.count({ where: { status: "CONFIRMED", createdAt: { gte: thirtyDaysAgo } } }),
      prisma.event.findMany({
        where: { status: "PUBLISHED", endsAt: { gte: now } },
        orderBy: [{ registrations: { _count: "desc" } }, { startsAt: "asc" }],
        take: 5,
        select: {
          id: true,
          title: true,
          startsAt: true,
          capacity: true,
          _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
        },
      }),
    ]);

  const roleCounts = Object.fromEntries(Object.values(Role).map((r) => [r, 0])) as Record<Role, number>;
  for (const row of usersByRole) roleCounts[row.role] = (row._count as { _all: number })._all;
  const statusCounts = { DRAFT: 0, PUBLISHED: 0, CANCELLED: 0 };
  for (const row of eventsByStatus) statusCounts[row.status] = (row._count as { _all: number })._all;

  res.json({
    users: { total: Object.values(roleCounts).reduce((a, b) => a + b, 0), byRole: roleCounts, newLast30Days: newUsers },
    events: { byStatus: statusCounts, upcoming: upcomingEvents },
    registrations: { confirmed, checkedIn, newLast30Days: newRegistrations },
    topUpcomingEvents: topEvents.map((e) => ({
      id: e.id,
      title: e.title,
      startsAt: e.startsAt.toISOString(),
      capacity: e.capacity,
      registeredCount: e._count.registrations,
    })),
  });
});

const usersQuery = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(Role).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

adminRouter.get("/users", async (req, res) => {
  const q = usersQuery.parse(req.query);
  const where: Prisma.UserWhereInput = {
    ...(q.role ? { role: q.role } : {}),
    ...(q.q
      ? { OR: [{ name: { contains: q.q, mode: "insensitive" } }, { email: { contains: q.q, mode: "insensitive" } }] }
      : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    prisma.user.count({ where }),
  ]);
  res.json(toPage(items.map(serializeUser), total, q.page, q.pageSize));
});

const updateUserSchema = z
  .object({ role: z.enum(Role).optional(), isActive: z.boolean().optional() })
  .refine((v) => v.role !== undefined || v.isActive !== undefined, "Provide a role or active status");

const ROLE_LABEL: Record<Role, string> = { USER: "attendee", ORGANIZER: "organiser", ADMIN: "administrator" };

adminRouter.patch("/users/:id", async (req, res) => {
  const me = currentUser(req);
  const id = parseId(req.params["id"], "User");
  if (id === me.id) throw badRequest("You cannot change your own role or status");
  const body = updateUserSchema.parse(req.body);
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw notFound("User not found");

  if (body.role && body.role !== "ORGANIZER" && body.role !== "ADMIN" && target.role !== body.role) {
    const owned = await prisma.event.count({ where: { organizerId: id, status: { not: "CANCELLED" }, endsAt: { gte: new Date() } } });
    if (owned > 0) throw conflict(`This user organises ${owned} upcoming event(s). Cancel or reassign them first.`);
  }

  const user = await prisma.user.update({ where: { id }, data: body });
  if (body.isActive === false) await revokeAllSessions(id);
  if (body.role && body.role !== target.role) {
    await notify({
      userIds: [id],
      type: "ROLE_CHANGED",
      title: "Your account role changed",
      body: `You are now an ${ROLE_LABEL[body.role]} on EventHub.`,
      link: "/account",
    });
  }
  res.json({ user: serializeUser(user) });
});
