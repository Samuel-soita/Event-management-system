import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { conflict, forbidden, notFound } from "../../lib/errors.js";
import { generateTicketCode } from "../../lib/security.js";
import { parseId, toPage } from "../../lib/validation.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { enqueue } from "../../jobs/queue.js";
import { createNotifications } from "../notifications/notify.js";
import { canManageEvent, eventIdParam, loadManagedEvent } from "../events/access.js";
import { eventInclude, registrationState, serializeEvent } from "../events/serialize.js";

const registrationInclude = {
  event: { include: eventInclude },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.RegistrationInclude;

type RegistrationWithEvent = Prisma.RegistrationGetPayload<{ include: typeof registrationInclude }>;

function serializeRegistration(r: RegistrationWithEvent, viewerId: string) {
  return {
    id: r.id,
    status: r.status,
    ticketCode: r.ticketCode,
    checkedInAt: r.checkedInAt?.toISOString() ?? null,
    cancelledAt: r.cancelledAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    attendee: r.user,
    event: serializeEvent(r.event, {
      canManage: false,
      registration: r.userId === viewerId ? r : null,
    }),
  };
}

const REGISTRATION_BLOCKED: Record<string, string> = {
  FULL: "This event is full",
  DEADLINE_PASSED: "Registration for this event has closed",
  STARTED: "This event has already started",
  ENDED: "This event has already ended",
  CANCELLED: "This event has been cancelled",
  NOT_PUBLISHED: "This event is not open for registration",
};

/** Routes nested under /api/events/:id */
export const eventRegistrationRouter = Router({ mergeParams: true });

eventRegistrationRouter.post("/register", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const eventId = eventIdParam(req);

  const { registration, jobs, created } = await prisma.$transaction(async (tx) => {
    // Row lock serialises concurrent registrations for the same event, so capacity can never be oversold.
    await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId}::uuid FOR UPDATE`;
    const event = await tx.event.findUnique({ where: { id: eventId }, include: eventInclude });
    if (!event || (event.status === "DRAFT" && !canManageEvent(user, event))) throw notFound("Event not found");
    if (event.organizerId === user.id) throw conflict("You cannot register for an event you organise");

    const existing = await tx.registration.findUnique({ where: { eventId_userId: { eventId, userId: user.id } } });
    if (existing?.status === "CONFIRMED") throw conflict("You are already registered for this event");

    const state = registrationState(event, event._count.registrations);
    if (state !== "OPEN") throw conflict(REGISTRATION_BLOCKED[state] ?? "Registration is not available");

    const registration = existing
      ? await tx.registration.update({
          where: { id: existing.id },
          data: { status: "CONFIRMED", cancelledAt: null, checkedInAt: null, ticketCode: generateTicketCode() },
          include: registrationInclude,
        })
      : await tx.registration.create({
          data: { eventId, userId: user.id, ticketCode: generateTicketCode() },
          include: registrationInclude,
        });

    const jobs = await createNotifications(
      {
        userIds: [user.id],
        type: "REGISTRATION_CONFIRMED",
        title: `You're going to ${event.title}`,
        body: `Your ticket code is ${registration.ticketCode}. Show it at the entrance.`,
        link: `/tickets/${registration.id}`,
        email: {
          subject: `Your ticket for ${event.title}`,
          paragraphs: [
            `Your place at “${event.title}” is confirmed.`,
            `Starts: ${event.startsAt.toUTCString()}`,
            `Where: ${event.isOnline ? "Online (the link is on your ticket)" : `${event.venue}, ${event.city}, ${event.country}`}`,
            `Ticket code: ${registration.ticketCode}`,
          ],
          ctaLabel: "View your ticket",
        },
      },
      tx,
    );
    return { registration, jobs, created: !existing };
  });

  await enqueue(jobs);
  res.status(created ? 201 : 200).json({ registration: serializeRegistration(registration, user.id) });
});

eventRegistrationRouter.delete("/register", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const eventId = eventIdParam(req);
  const registration = await prisma.registration.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
    include: { event: true },
  });
  if (!registration || registration.status !== "CONFIRMED") throw notFound("You are not registered for this event");
  if (registration.checkedInAt) throw conflict("You have already checked in to this event");
  if (registration.event.startsAt <= new Date()) throw conflict("This event has already started");

  const jobs = await prisma.$transaction(async (tx) => {
    await tx.registration.update({ where: { id: registration.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    return createNotifications(
      {
        userIds: [user.id],
        type: "REGISTRATION_CANCELLED",
        title: `Registration cancelled: ${registration.event.title}`,
        body: "You are no longer registered. You can register again while places remain.",
        link: `/events/${eventId}`,
      },
      tx,
    );
  });
  await enqueue(jobs);
  res.status(204).end();
});

// ---------- Organiser: attendees and check-in ----------

const attendeesQuery = z.object({
  status: z.enum(["CONFIRMED", "CANCELLED", "CHECKED_IN"]).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

function attendeeWhere(eventId: string, q: z.infer<typeof attendeesQuery>): Prisma.RegistrationWhereInput {
  return {
    eventId,
    ...(q.status === "CHECKED_IN"
      ? { status: "CONFIRMED", checkedInAt: { not: null } }
      : q.status
        ? { status: q.status }
        : {}),
    ...(q.q
      ? {
          OR: [
            { ticketCode: { contains: q.q, mode: "insensitive" } },
            { user: { name: { contains: q.q, mode: "insensitive" } } },
            { user: { email: { contains: q.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
}

const serializeAttendee = (r: Prisma.RegistrationGetPayload<{ include: { user: { select: { id: true; name: true; email: true } } } }>) => ({
  id: r.id,
  status: r.status,
  ticketCode: r.ticketCode,
  checkedInAt: r.checkedInAt?.toISOString() ?? null,
  cancelledAt: r.cancelledAt?.toISOString() ?? null,
  createdAt: r.createdAt.toISOString(),
  user: r.user,
});

eventRegistrationRouter.get("/attendees", requireAuth, async (req, res) => {
  const event = await loadManagedEvent(req);
  const q = attendeesQuery.parse(req.query);
  const where = attendeeWhere(event.id, q);
  const [items, total, confirmed, checkedIn, cancelled] = await prisma.$transaction([
    prisma.registration.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.registration.count({ where }),
    prisma.registration.count({ where: { eventId: event.id, status: "CONFIRMED" } }),
    prisma.registration.count({ where: { eventId: event.id, status: "CONFIRMED", checkedInAt: { not: null } } }),
    prisma.registration.count({ where: { eventId: event.id, status: "CANCELLED" } }),
  ]);
  res.json({ ...toPage(items.map(serializeAttendee), total, q.page, q.pageSize), summary: { confirmed, checkedIn, cancelled } });
});

/** Neutralises spreadsheet formula injection and quotes per RFC 4180. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

eventRegistrationRouter.get("/attendees.csv", requireAuth, async (req, res) => {
  const event = await loadManagedEvent(req);
  const rows = await prisma.registration.findMany({
    where: { eventId: event.id },
    include: { user: { select: { name: true, email: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const header = ["Name", "Email", "Ticket code", "Status", "Registered at", "Checked in at"];
  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((r) =>
      [r.user.name, r.user.email, r.ticketCode, r.status, r.createdAt.toISOString(), r.checkedInAt?.toISOString() ?? ""]
        .map(csvCell)
        .join(","),
    ),
  ];
  res
    .type("text/csv; charset=utf-8")
    .setHeader("Content-Disposition", `attachment; filename="attendees-${event.id}.csv"`)
    .send("\uFEFF" + lines.join("\r\n") + "\r\n");
});

const checkInSchema = z.object({
  ticketCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Enter a ticket code")
    .max(32)
    .transform((c) => (c.startsWith("EH-") ? c : `EH-${c}`)),
});

eventRegistrationRouter.post("/check-in", requireAuth, async (req, res) => {
  const event = await loadManagedEvent(req);
  if (event.status !== "PUBLISHED") throw conflict("Only published events accept check-ins");
  const { ticketCode } = checkInSchema.parse(req.body);

  const registration = await prisma.registration.findFirst({
    where: { eventId: event.id, ticketCode },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  if (!registration) throw notFound("No ticket with that code for this event");
  if (registration.status !== "CONFIRMED") throw conflict(`${registration.user.name}'s registration was cancelled`);

  // Conditional update so two scanners cannot both check the same ticket in.
  const { count } = await prisma.registration.updateMany({
    where: { id: registration.id, checkedInAt: null },
    data: { checkedInAt: new Date() },
  });
  if (count === 0) {
    const current = await prisma.registration.findUniqueOrThrow({ where: { id: registration.id } });
    throw conflict(`${registration.user.name} already checked in at ${current.checkedInAt?.toISOString() ?? "an earlier time"}`);
  }
  const updated = await prisma.registration.findUniqueOrThrow({
    where: { id: registration.id },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  res.json({ attendee: serializeAttendee(updated) });
});

eventRegistrationRouter.delete("/check-in/:registrationId", requireAuth, async (req, res) => {
  const event = await loadManagedEvent(req);
  const registrationId = parseId(req.params["registrationId"], "Registration");
  const { count } = await prisma.registration.updateMany({
    where: { id: registrationId, eventId: event.id, checkedInAt: { not: null } },
    data: { checkedInAt: null },
  });
  if (count === 0) throw notFound("No checked-in ticket with that id for this event");
  res.status(204).end();
});

// ---------- Attendee: my tickets ----------

export const registrationsRouter = Router();
registrationsRouter.use(requireAuth);

const mineQuery = z.object({
  when: z.enum(["upcoming", "past", "all"]).default("upcoming"),
  status: z.enum(["CONFIRMED", "CANCELLED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

registrationsRouter.get("/mine", async (req, res) => {
  const user = currentUser(req);
  const q = mineQuery.parse(req.query);
  const now = new Date();
  const where: Prisma.RegistrationWhereInput = {
    userId: user.id,
    ...(q.status ? { status: q.status } : {}),
    ...(q.when === "upcoming" ? { event: { endsAt: { gte: now } } } : {}),
    ...(q.when === "past" ? { event: { endsAt: { lt: now } } } : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.registration.findMany({
      where,
      include: registrationInclude,
      orderBy: [{ event: { startsAt: q.when === "past" ? "desc" : "asc" } }, { id: "asc" }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.registration.count({ where }),
  ]);
  res.json(toPage(items.map((r) => serializeRegistration(r, user.id)), total, q.page, q.pageSize));
});

registrationsRouter.get("/:registrationId", async (req, res) => {
  const user = currentUser(req);
  const id = parseId(req.params["registrationId"], "Ticket");
  const registration = await prisma.registration.findUnique({ where: { id }, include: registrationInclude });
  if (!registration) throw notFound("Ticket not found");
  if (registration.userId !== user.id && !canManageEvent(user, registration.event)) throw forbidden("This is not your ticket");
  res.json({ registration: serializeRegistration(registration, user.id) });
});

