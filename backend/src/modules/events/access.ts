import type { Request } from "express";
import { prisma } from "../../lib/prisma.js";
import { forbidden, notFound } from "../../lib/errors.js";
import { parseId } from "../../lib/validation.js";
import { currentUser } from "../../middleware/auth.js";
import { eventInclude, type EventWithMeta } from "./serialize.js";

/** The :id of /api/events/:id, also from routers mounted with mergeParams. */
export const eventIdParam = (req: Request): string => parseId((req.params as Record<string, unknown>)["id"], "Event");

export const canManageEvent = (user: Request["user"], event: { organizerId: string }) =>
  !!user && (user.role === "ADMIN" || user.id === event.organizerId);

/** Loads an event the viewer is allowed to see. Drafts are invisible (404) to everyone but their managers. */
export async function loadVisibleEvent(req: Request): Promise<EventWithMeta> {
  const id = eventIdParam(req);
  const event = await prisma.event.findUnique({ where: { id }, include: eventInclude });
  if (!event) throw notFound("Event not found");
  if (event.status === "DRAFT" && !canManageEvent(req.user, event)) throw notFound("Event not found");
  return event;
}

/** Loads an event the current user organises (or any event, for admins). */
export async function loadManagedEvent(req: Request): Promise<EventWithMeta> {
  const user = currentUser(req);
  const event = await loadVisibleEvent(req);
  if (!canManageEvent(user, event)) throw forbidden("Only the organiser can manage this event");
  return event;
}
