import type { Event, Prisma, Registration } from "../../generated/prisma/client.js";

/** Include clause that every event read uses, so counts and organizer are always present. */
export const eventInclude = {
  organizer: { select: { id: true, name: true } },
  _count: { select: { registrations: { where: { status: "CONFIRMED" } } } },
} satisfies Prisma.EventInclude;

export type EventWithMeta = Event & {
  organizer: { id: string; name: string };
  _count: { registrations: number };
};

export interface ViewerContext {
  registration?: Pick<Registration, "id" | "status" | "ticketCode" | "checkedInAt"> | null;
  canManage?: boolean;
  rating?: { average: number | null; count: number };
}

export type RegistrationState =
  | "OPEN"
  | "FULL"
  | "DEADLINE_PASSED"
  | "STARTED"
  | "ENDED"
  | "CANCELLED"
  | "NOT_PUBLISHED";

export function registrationState(e: Pick<Event, "status" | "startsAt" | "endsAt" | "registrationDeadline" | "capacity">, confirmed: number, now = new Date()): RegistrationState {
  if (e.status === "CANCELLED") return "CANCELLED";
  if (e.status !== "PUBLISHED") return "NOT_PUBLISHED";
  if (e.endsAt <= now) return "ENDED";
  if (e.startsAt <= now) return "STARTED";
  if (e.registrationDeadline && e.registrationDeadline < now) return "DEADLINE_PASSED";
  if (e.capacity !== null && confirmed >= e.capacity) return "FULL";
  return "OPEN";
}

export function serializeEvent(e: EventWithMeta, viewer: ViewerContext = {}) {
  const confirmed = e._count.registrations;
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    category: e.category,
    venue: e.venue,
    city: e.city,
    country: e.country,
    isOnline: e.isOnline,
    // The join link is only for people who are going, and for the organiser.
    onlineUrl: viewer.canManage || viewer.registration?.status === "CONFIRMED" ? e.onlineUrl : null,
    coverImageUrl: e.coverImageUrl,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    registrationDeadline: e.registrationDeadline?.toISOString() ?? null,
    capacity: e.capacity,
    registeredCount: confirmed,
    spotsLeft: e.capacity === null ? null : Math.max(0, e.capacity - confirmed),
    status: e.status,
    isFeatured: e.isFeatured,
    tags: e.tags,
    organizer: e.organizer,
    registrationState: registrationState(e, confirmed),
    publishedAt: e.publishedAt?.toISOString() ?? null,
    cancelledAt: e.cancelledAt?.toISOString() ?? null,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
    ...(viewer.canManage !== undefined ? { canManage: viewer.canManage } : {}),
    ...(viewer.registration !== undefined
      ? {
          myRegistration: viewer.registration
            ? {
                id: viewer.registration.id,
                status: viewer.registration.status,
                ticketCode: viewer.registration.ticketCode,
                checkedInAt: viewer.registration.checkedInAt?.toISOString() ?? null,
              }
            : null,
        }
      : {}),
    ...(viewer.rating ? { rating: viewer.rating } : {}),
  };
}

export type SerializedEvent = ReturnType<typeof serializeEvent>;
