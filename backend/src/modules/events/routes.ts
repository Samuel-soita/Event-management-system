import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "../../generated/prisma/client.js";
import { EventStatus } from "../../generated/prisma/enums.js";
import { prisma } from "../../lib/prisma.js";
import { conflict, forbidden } from "../../lib/errors.js";
import { toPage } from "../../lib/validation.js";
import { currentUser, requireAuth, requireRole } from "../../middleware/auth.js";
import { enqueue } from "../../jobs/queue.js";
import { createNotifications } from "../notifications/notify.js";
import { assertEventConsistency, createEventSchema, listEventsQuery, updateEventSchema } from "./schemas.js";
import { eventInclude, serializeEvent } from "./serialize.js";
import { canManageEvent, loadManagedEvent, loadVisibleEvent } from "./access.js";
import { buildIcs } from "./ics.js";

export const eventsRouter = Router();

const startOfDayUtc = (d: string) => new Date(`${d}T00:00:00.000Z`);
const endOfDayUtc = (d: string) => new Date(`${d}T23:59:59.999Z`);

// ---------- Public catalogue ----------

eventsRouter.get("/", async (req, res) => {
  const q = listEventsQuery.parse(req.query);
  const now = new Date();
  const and: Prisma.EventWhereInput[] = [{ status: "PUBLISHED" }];

  if (q.when === "upcoming") and.push({ endsAt: { gte: now } });
  if (q.when === "past") and.push({ endsAt: { lt: now } });
  if (q.category) and.push({ category: q.category });
  if (q.city) and.push({ city: { equals: q.city, mode: "insensitive" } });
  if (q.featured !== undefined) and.push({ isFeatured: q.featured });
  if (q.from) and.push({ startsAt: { gte: startOfDayUtc(q.from) } });
  if (q.to) and.push({ startsAt: { lte: endOfDayUtc(q.to) } });
  if (q.q) {
    and.push({
      OR: [
        { title: { contains: q.q, mode: "insensitive" } },
        { description: { contains: q.q, mode: "insensitive" } },
        { venue: { contains: q.q, mode: "insensitive" } },
        { city: { contains: q.q, mode: "insensitive" } },
        { tags: { has: q.q.toLowerCase() } },
      ],
    });
  }

  const where: Prisma.EventWhereInput = { AND: and };
  const orderBy: Prisma.EventOrderByWithRelationInput[] =
    q.sort === "newest"
      ? [{ publishedAt: "desc" }, { id: "asc" }]
      : [{ startsAt: q.when === "past" ? "desc" : "asc" }, { id: "asc" }];

  const [items, total] = await prisma.$transaction([
    prisma.event.findMany({ where, orderBy, include: eventInclude, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    prisma.event.count({ where }),
  ]);
  res.json(toPage(items.map((e) => serializeEvent(e)), total, q.page, q.pageSize));
});

/** Filter options for the catalogue, drawn from events people can actually register for. */
eventsRouter.get("/facets", async (_req, res) => {
  const rows = await prisma.event.findMany({
    where: { status: "PUBLISHED", endsAt: { gte: new Date() } },
    select: { city: true },
    distinct: ["city"],
    orderBy: { city: "asc" },
  });
  res.json({ cities: rows.map((r) => r.city) });
});

// ---------- Organiser workspace ----------

const mineQuery = z.object({
  status: z.enum(EventStatus).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

eventsRouter.get("/mine", requireRole("ORGANIZER", "ADMIN"), async (req, res) => {
  const user = currentUser(req);
  const q = mineQuery.parse(req.query);
  const where: Prisma.EventWhereInput = {
    ...(user.role === "ADMIN" ? {} : { organizerId: user.id }),
    ...(q.status ? { status: q.status } : {}),
    ...(q.q ? { title: { contains: q.q, mode: "insensitive" } } : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      orderBy: [{ startsAt: "desc" }, { id: "asc" }],
      include: eventInclude,
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.event.count({ where }),
  ]);
  res.json(toPage(items.map((e) => serializeEvent(e, { canManage: true })), total, q.page, q.pageSize));
});

eventsRouter.post("/", requireRole("ORGANIZER", "ADMIN"), async (req, res) => {
  const user = currentUser(req);
  const { publish, isFeatured, ...body } = createEventSchema.parse(req.body);
  if (isFeatured !== undefined && user.role !== "ADMIN") throw forbidden("Only admins can feature events");
  assertEventConsistency(body, { mustStartInFuture: true });

  const event = await prisma.event.create({
    data: {
      ...body,
      onlineUrl: body.isOnline ? body.onlineUrl : null,
      organizerId: user.id,
      isFeatured: isFeatured ?? false,
      status: publish ? "PUBLISHED" : "DRAFT",
      publishedAt: publish ? new Date() : null,
    },
    include: eventInclude,
  });
  res.status(201).json({ event: serializeEvent(event, { canManage: true }) });
});

// ---------- Single event ----------

eventsRouter.get("/:id", async (req, res) => {
  const event = await loadVisibleEvent(req);
  const user = req.user;
  const [registration, rating] = await Promise.all([
    user
      ? prisma.registration.findUnique({
          where: { eventId_userId: { eventId: event.id, userId: user.id } },
          select: { id: true, status: true, ticketCode: true, checkedInAt: true },
        })
      : Promise.resolve(undefined),
    prisma.review.aggregate({ where: { eventId: event.id }, _avg: { rating: true }, _count: { _all: true } }),
  ]);
  res.json({
    event: serializeEvent(event, {
      canManage: canManageEvent(user, event),
      ...(user ? { registration } : {}),
      rating: {
        average: rating._avg.rating === null ? null : Math.round(rating._avg.rating * 10) / 10,
        count: rating._count._all,
      },
    }),
  });
});

const LOGISTICS_FIELDS = ["startsAt", "endsAt", "venue", "city", "country", "isOnline", "onlineUrl"] as const;

eventsRouter.patch("/:id", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const event = await loadManagedEvent(req);
  const body = updateEventSchema.parse(req.body);

  if (body.isFeatured !== undefined && user.role !== "ADMIN") throw forbidden("Only admins can feature events");
  if (event.status === "CANCELLED") throw conflict("Cancelled events cannot be edited");
  if (event.endsAt <= new Date() && Object.keys(body).some((k) => k !== "isFeatured")) {
    throw conflict("Events that have ended cannot be edited");
  }

  const merged = { ...event, ...body };
  const timingChanged = body.startsAt !== undefined && body.startsAt.getTime() !== event.startsAt.getTime();
  assertEventConsistency(merged, { mustStartInFuture: timingChanged });

  if (body.capacity !== undefined && body.capacity !== null && body.capacity < event._count.registrations) {
    throw conflict(`Capacity cannot be lower than the ${event._count.registrations} people already registered`);
  }

  const changedLogistics = LOGISTICS_FIELDS.filter((f) => {
    if (!(f in body)) return false;
    const before = event[f];
    const after = merged[f];
    return before instanceof Date && after instanceof Date ? before.getTime() !== after.getTime() : before !== after;
  });

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.event.update({
      where: { id: event.id },
      data: {
        ...body,
        ...(merged.isOnline ? {} : { onlineUrl: null }),
        // A new start time means attendees should get a fresh reminder.
        ...(timingChanged ? { reminderSentAt: null } : {}),
      },
      include: eventInclude,
    });
    let jobs: Awaited<ReturnType<typeof createNotifications>> = [];
    if (event.status === "PUBLISHED" && changedLogistics.length > 0) {
      const attendees = await tx.registration.findMany({
        where: { eventId: event.id, status: "CONFIRMED" },
        select: { userId: true },
      });
      jobs = await createNotifications(
        {
          userIds: attendees.map((a) => a.userId),
          type: "EVENT_UPDATED",
          title: `Update: ${result.title}`,
          body: "The time or location of an event you are attending has changed. Check the latest details.",
          link: `/events/${result.id}`,
          email: {
            subject: `Event details changed: ${result.title}`,
            paragraphs: [`The organiser changed the time or location of “${result.title}”.`, "Open the event to see the latest details."],
            ctaLabel: "View event",
          },
        },
        tx,
      );
    }
    return { result, jobs };
  });
  await enqueue(updated.jobs);
  res.json({ event: serializeEvent(updated.result, { canManage: true }) });
});

eventsRouter.post("/:id/publish", requireAuth, async (req, res) => {
  const event = await loadManagedEvent(req);
  if (event.status !== "DRAFT") throw conflict("Only draft events can be published");
  assertEventConsistency(event, { mustStartInFuture: true });
  const updated = await prisma.event.update({
    where: { id: event.id },
    data: { status: "PUBLISHED", publishedAt: new Date() },
    include: eventInclude,
  });
  res.json({ event: serializeEvent(updated, { canManage: true }) });
});

eventsRouter.post("/:id/cancel", requireAuth, async (req, res) => {
  const event = await loadManagedEvent(req);
  if (event.status === "CANCELLED") throw conflict("This event is already cancelled");
  if (event.endsAt <= new Date()) throw conflict("Events that have ended cannot be cancelled");
  const { reason } = z.object({ reason: z.string().trim().max(500).optional() }).parse(req.body ?? {});

  const { updated, jobs } = await prisma.$transaction(async (tx) => {
    const updated = await tx.event.update({
      where: { id: event.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), isFeatured: false },
      include: eventInclude,
    });
    const attendees = await tx.registration.findMany({ where: { eventId: event.id, status: "CONFIRMED" }, select: { userId: true } });
    const jobs = await createNotifications(
      {
        userIds: attendees.map((a) => a.userId),
        type: "EVENT_CANCELLED",
        title: `Cancelled: ${event.title}`,
        body: reason ? `The organiser cancelled this event: ${reason}` : "The organiser cancelled this event.",
        link: `/events/${event.id}`,
        email: {
          subject: `Event cancelled: ${event.title}`,
          paragraphs: [
            `We are sorry — “${event.title}” has been cancelled by its organiser.`,
            ...(reason ? [`Reason given: ${reason}`] : []),
          ],
          ctaLabel: "View event",
        },
      },
      tx,
    );
    return { updated, jobs };
  });
  await enqueue(jobs);
  res.json({ event: serializeEvent(updated, { canManage: true }) });
});

eventsRouter.delete("/:id", requireAuth, async (req, res) => {
  const event = await loadManagedEvent(req);
  if (event.status === "PUBLISHED" && event._count.registrations > 0) {
    throw conflict("People are registered for this event. Cancel it first so they are notified, then delete it.");
  }
  await prisma.event.delete({ where: { id: event.id } });
  res.status(204).end();
});

eventsRouter.get("/:id/calendar.ics", async (req, res) => {
  const event = await loadVisibleEvent(req);
  res
    .type("text/calendar; charset=utf-8")
    .setHeader("Content-Disposition", `attachment; filename="event-${event.id}.ics"`)
    .send(buildIcs(event));
});
