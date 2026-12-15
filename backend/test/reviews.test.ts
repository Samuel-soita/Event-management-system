import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { api, createUser, hoursFromNow, insertEvent } from "./helpers.js";

async function pastEventWithAttendee() {
  const org = await createUser("ORGANIZER");
  const attendee = await createUser();
  const event = await insertEvent(org.id, { startsAt: hoursFromNow(-6), endsAt: hoursFromNow(-2) });
  await prisma.registration.create({ data: { eventId: event.id, userId: attendee.id, ticketCode: "EH-REVW-AAAA" } });
  return { org, attendee, event };
}

describe("reviews", () => {
  it("lets attendees review a finished event once, and edit it", async () => {
    const { attendee, event } = await pastEventWithAttendee();
    const before = await api().get(`/api/events/${event.id}/reviews`).set(attendee.auth);
    expect(before.body).toMatchObject({ canReview: true, myReview: null, total: 0, average: null });

    const created = await api().put(`/api/events/${event.id}/reviews/me`).set(attendee.auth).send({ rating: 4, comment: "Great talks" });
    expect(created.status).toBe(201);
    const updated = await api().put(`/api/events/${event.id}/reviews/me`).set(attendee.auth).send({ rating: 5 });
    expect(updated.status).toBe(200);
    expect(updated.body.review).toMatchObject({ rating: 5, comment: "" });

    const list = await api().get(`/api/events/${event.id}/reviews`);
    expect(list.body).toMatchObject({ total: 1, average: 5, canReview: false, myReview: null });
    expect(list.body.items[0].user.name).toBe(attendee.name);
    expect((await api().get(`/api/events/${event.id}`)).body.event.rating).toEqual({ average: 5, count: 1 });
  });

  it("refuses non-attendees, unfinished events and invalid ratings", async () => {
    const { attendee, event } = await pastEventWithAttendee();
    const outsider = await createUser();
    expect((await api().put(`/api/events/${event.id}/reviews/me`).set(outsider.auth).send({ rating: 5 })).status).toBe(403);
    expect((await api().put(`/api/events/${event.id}/reviews/me`).set(attendee.auth).send({ rating: 6 })).status).toBe(400);
    expect((await api().put(`/api/events/${event.id}/reviews/me`).set(attendee.auth).send({ rating: 2.5 })).status).toBe(400);
    expect((await api().put(`/api/events/${event.id}/reviews/me`).send({ rating: 5 })).status).toBe(401);

    const org = await createUser("ORGANIZER");
    const future = await insertEvent(org.id);
    await prisma.registration.create({ data: { eventId: future.id, userId: attendee.id, ticketCode: "EH-FUTR-AAAA" } });
    expect((await api().put(`/api/events/${future.id}/reviews/me`).set(attendee.auth).send({ rating: 5 })).status).toBe(409);
  });

  it("deletes your own review", async () => {
    const { attendee, event } = await pastEventWithAttendee();
    await api().put(`/api/events/${event.id}/reviews/me`).set(attendee.auth).send({ rating: 3, comment: "OK" }).expect(201);
    await api().delete(`/api/events/${event.id}/reviews/me`).set(attendee.auth).expect(204);
    expect((await api().delete(`/api/events/${event.id}/reviews/me`).set(attendee.auth)).status).toBe(404);
  });
});
