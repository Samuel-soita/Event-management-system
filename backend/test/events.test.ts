import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { api, createUser, eventPayload, hoursFromNow, insertEvent, register } from "./helpers.js";

describe("creating events", () => {
  it("requires sign-in and the organiser or admin role", async () => {
    expect((await api().post("/api/events").send(eventPayload())).status).toBe(401);
    const attendee = await createUser("USER");
    expect((await api().post("/api/events").set(attendee.auth).send(eventPayload())).status).toBe(403);
  });

  it("creates a draft by default and a published event on request", async () => {
    const org = await createUser("ORGANIZER");
    const draft = await api().post("/api/events").set(org.auth).send(eventPayload());
    expect(draft.status).toBe(201);
    expect(draft.body.event).toMatchObject({
      status: "DRAFT",
      registeredCount: 0,
      spotsLeft: 100,
      tags: ["tech", "cloud"],
      organizer: { id: org.id, name: org.name },
      registrationState: "NOT_PUBLISHED",
      canManage: true,
    });
    const published = await api().post("/api/events").set(org.auth).send(eventPayload({ publish: true }));
    expect(published.body.event.status).toBe("PUBLISHED");
    expect(published.body.event.registrationState).toBe("OPEN");
  });

  it("enforces time, link and field rules", async () => {
    const org = await createUser("ORGANIZER");
    const post = (o: Record<string, unknown>) => api().post("/api/events").set(org.auth).send(eventPayload(o));

    const endBeforeStart = await post({ endsAt: hoursFromNow(70).toISOString() });
    expect(endBeforeStart.status).toBe(400);
    expect(endBeforeStart.body.error.details.fields.endsAt).toBeTruthy();

    const past = await post({ startsAt: hoursFromNow(-2).toISOString(), endsAt: hoursFromNow(1).toISOString() });
    expect(past.body.error.details.fields.startsAt).toMatch(/future/);

    const lateDeadline = await post({ registrationDeadline: hoursFromNow(75).toISOString() });
    expect(lateDeadline.body.error.details.fields.registrationDeadline).toBeTruthy();

    const onlineNoLink = await post({ isOnline: true });
    expect(onlineNoLink.body.error.details.fields.onlineUrl).toBeTruthy();

    const badCategory = await post({ category: "PARTY" });
    expect(badCategory.status).toBe(400);

    const badUrl = await post({ coverImageUrl: "javascript:alert(1)" });
    expect(badUrl.status).toBe(400);
    const insecureImage = await post({ coverImageUrl: "http://example.com/a.jpg" });
    expect(insecureImage.body.error.details.fields.coverImageUrl).toMatch(/https/);
    const okImage = await post({ coverImageUrl: "https://example.com/a.jpg" });
    expect(okImage.status).toBe(201);

    const badCapacity = await post({ capacity: 0 });
    expect(badCapacity.status).toBe(400);
  });

  it("only lets admins feature events", async () => {
    const org = await createUser("ORGANIZER");
    expect((await api().post("/api/events").set(org.auth).send(eventPayload({ isFeatured: true }))).status).toBe(403);
    const admin = await createUser("ADMIN");
    const res = await api().post("/api/events").set(admin.auth).send(eventPayload({ isFeatured: true, publish: true }));
    expect(res.body.event.isFeatured).toBe(true);
  });
});

describe("browsing the catalogue", () => {
  it("lists only published events that have not ended, soonest first", async () => {
    const org = await createUser("ORGANIZER");
    await insertEvent(org.id, { title: "Later", startsAt: hoursFromNow(100), endsAt: hoursFromNow(102) });
    await insertEvent(org.id, { title: "Sooner", startsAt: hoursFromNow(10), endsAt: hoursFromNow(12) });
    await insertEvent(org.id, { title: "Draft", status: "DRAFT", publishedAt: null });
    await insertEvent(org.id, { title: "Cancelled", status: "CANCELLED" });
    await insertEvent(org.id, { title: "Over", startsAt: hoursFromNow(-10), endsAt: hoursFromNow(-8) });

    const res = await api().get("/api/events");
    expect(res.status).toBe(200);
    expect(res.body.items.map((e: { title: string }) => e.title)).toEqual(["Sooner", "Later"]);
    expect(res.body).toMatchObject({ total: 2, page: 1, totalPages: 1 });

    const past = await api().get("/api/events?when=past");
    expect(past.body.items.map((e: { title: string }) => e.title)).toEqual(["Over"]);
  });

  it("searches title, description, venue, city and tags, and filters", async () => {
    const org = await createUser("ORGANIZER");
    await insertEvent(org.id, { title: "Jazz night", category: "CONCERT", city: "Mombasa", tags: ["music"] });
    await insertEvent(org.id, { title: "Rust workshop", category: "WORKSHOP", city: "Nairobi", isFeatured: true, venue: "iHub" });

    const titles = async (qs: string) => (await api().get(`/api/events?${qs}`)).body.items.map((e: { title: string }) => e.title);
    expect(await titles("q=jazz")).toEqual(["Jazz night"]);
    expect(await titles("q=MUSIC")).toEqual(["Jazz night"]);
    expect(await titles("q=ihub")).toEqual(["Rust workshop"]);
    expect(await titles("category=WORKSHOP")).toEqual(["Rust workshop"]);
    expect(await titles("city=mombasa")).toEqual(["Jazz night"]);
    expect(await titles("featured=true")).toEqual(["Rust workshop"]);
    expect(await titles("q=nothing-matches")).toEqual([]);
  });

  it("filters by date range and paginates", async () => {
    const org = await createUser("ORGANIZER");
    for (let i = 1; i <= 5; i++) {
      await insertEvent(org.id, { title: `Day ${i}`, startsAt: hoursFromNow(24 * i), endsAt: hoursFromNow(24 * i + 2) });
    }
    const page2 = await api().get("/api/events?pageSize=2&page=2");
    expect(page2.body.items.map((e: { title: string }) => e.title)).toEqual(["Day 3", "Day 4"]);
    expect(page2.body.totalPages).toBe(3);

    const day3 = hoursFromNow(72).toISOString().slice(0, 10);
    const ranged = await api().get(`/api/events?from=${day3}&to=${day3}`);
    expect(ranged.body.items.map((e: { title: string }) => e.title)).toContain("Day 3");
    expect(ranged.body.items.length).toBeLessThanOrEqual(2);
  });

  it("rejects invalid query parameters", async () => {
    expect((await api().get("/api/events?category=NOPE")).status).toBe(400);
    expect((await api().get("/api/events?page=0")).status).toBe(400);
    expect((await api().get("/api/events?from=yesterday")).status).toBe(400);
  });

  it("returns facets for the city filter", async () => {
    const org = await createUser("ORGANIZER");
    await insertEvent(org.id, { city: "Nairobi" });
    await insertEvent(org.id, { city: "Kisumu" });
    await insertEvent(org.id, { city: "Hidden", status: "DRAFT" });
    const res = await api().get("/api/events/facets");
    expect(res.body.cities).toEqual(["Kisumu", "Nairobi"]);
  });
});

describe("viewing one event", () => {
  it("hides drafts from everyone but their organiser and admins", async () => {
    const org = await createUser("ORGANIZER");
    const draft = await insertEvent(org.id, { status: "DRAFT", publishedAt: null });
    expect((await api().get(`/api/events/${draft.id}`)).status).toBe(404);
    const other = await createUser("ORGANIZER");
    expect((await api().get(`/api/events/${draft.id}`).set(other.auth)).status).toBe(404);
    expect((await api().get(`/api/events/${draft.id}`).set(org.auth)).status).toBe(200);
    const admin = await createUser("ADMIN");
    expect((await api().get(`/api/events/${draft.id}`).set(admin.auth)).status).toBe(200);
  });

  it("returns 404 for unknown and malformed ids", async () => {
    expect((await api().get("/api/events/00000000-0000-4000-8000-000000000000")).status).toBe(404);
    expect((await api().get("/api/events/abc")).status).toBe(404);
  });

  it("shows the viewer's registration and only reveals the online link to attendees and the organiser", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { isOnline: true, onlineUrl: "https://meet.example.com/abc" });
    const anon = await api().get(`/api/events/${event.id}`);
    expect(anon.body.event.onlineUrl).toBeNull();
    expect(anon.body.event.myRegistration).toBeUndefined();

    const user = await createUser();
    const before = await api().get(`/api/events/${event.id}`).set(user.auth);
    expect(before.body.event.myRegistration).toBeNull();
    expect(before.body.event.onlineUrl).toBeNull();

    await register(user, event.id).expect(201);
    const after = await api().get(`/api/events/${event.id}`).set(user.auth);
    expect(after.body.event.myRegistration.status).toBe("CONFIRMED");
    expect(after.body.event.onlineUrl).toBe("https://meet.example.com/abc");
    expect((await api().get(`/api/events/${event.id}`).set(org.auth)).body.event.onlineUrl).toBe("https://meet.example.com/abc");
  });

  it("exports a valid iCalendar file", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { title: "Comma, semicolon; test" });
    const res = await api().get(`/api/events/${event.id}/calendar.ics`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/calendar/);
    expect(res.text).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(res.text).toContain("SUMMARY:Comma\\, semicolon\\; test");
    expect(res.text).toContain(`UID:${event.id}@eventhub`);
    expect(res.text.split("\r\n").every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
  });
});

describe("managing events", () => {
  it("lets only the organiser or an admin edit", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id);
    const other = await createUser("ORGANIZER");
    expect((await api().patch(`/api/events/${event.id}`).set(other.auth).send({ title: "Hijack" })).status).toBe(403);
    const ok = await api().patch(`/api/events/${event.id}`).set(org.auth).send({ title: "Renamed event" });
    expect(ok.status).toBe(200);
    expect(ok.body.event.title).toBe("Renamed event");
    const admin = await createUser("ADMIN");
    expect((await api().patch(`/api/events/${event.id}`).set(admin.auth).send({ isFeatured: true })).body.event.isFeatured).toBe(true);
    expect((await api().patch(`/api/events/${event.id}`).set(org.auth).send({ isFeatured: false })).status).toBe(403);
  });

  it("rejects an empty update and edits to cancelled or finished events", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id);
    expect((await api().patch(`/api/events/${event.id}`).set(org.auth).send({})).status).toBe(400);
    const cancelled = await insertEvent(org.id, { status: "CANCELLED" });
    expect((await api().patch(`/api/events/${cancelled.id}`).set(org.auth).send({ title: "Nope nope" })).status).toBe(409);
    const ended = await insertEvent(org.id, { startsAt: hoursFromNow(-5), endsAt: hoursFromNow(-1) });
    expect((await api().patch(`/api/events/${ended.id}`).set(org.auth).send({ title: "Nope nope" })).status).toBe(409);
  });

  it("validates the merged result of a partial update", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { startsAt: hoursFromNow(48), endsAt: hoursFromNow(50) });
    const res = await api().patch(`/api/events/${event.id}`).set(org.auth).send({ endsAt: hoursFromNow(47).toISOString() });
    expect(res.status).toBe(400);
  });

  it("will not shrink capacity below the people already registered", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { capacity: 10 });
    for (let i = 0; i < 3; i++) await register(await createUser(), event.id).expect(201);
    expect((await api().patch(`/api/events/${event.id}`).set(org.auth).send({ capacity: 2 })).status).toBe(409);
    expect((await api().patch(`/api/events/${event.id}`).set(org.auth).send({ capacity: 3 })).status).toBe(200);
    expect((await api().patch(`/api/events/${event.id}`).set(org.auth).send({ capacity: null })).body.event.spotsLeft).toBeNull();
  });

  it("notifies attendees when the time or place changes, but not for cosmetic edits", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { reminderSentAt: new Date() });
    const user = await createUser();
    await register(user, event.id).expect(201);
    const count = () => prisma.notification.count({ where: { userId: user.id, type: "EVENT_UPDATED" } });

    await api().patch(`/api/events/${event.id}`).set(org.auth).send({ title: "Cosmetic change" }).expect(200);
    expect(await count()).toBe(0);
    await api().patch(`/api/events/${event.id}`).set(org.auth).send({ venue: "New venue hall" }).expect(200);
    expect(await count()).toBe(1);
    await api()
      .patch(`/api/events/${event.id}`)
      .set(org.auth)
      .send({ startsAt: hoursFromNow(60).toISOString(), endsAt: hoursFromNow(62).toISOString() })
      .expect(200);
    expect(await count()).toBe(2);
    // A new start time re-arms the reminder.
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).reminderSentAt).toBeNull();
  });

  it("publishes drafts once, and only with a future start", async () => {
    const org = await createUser("ORGANIZER");
    const draft = await insertEvent(org.id, { status: "DRAFT", publishedAt: null });
    const res = await api().post(`/api/events/${draft.id}/publish`).set(org.auth);
    expect(res.status).toBe(200);
    expect(res.body.event.status).toBe("PUBLISHED");
    expect((await api().post(`/api/events/${draft.id}/publish`).set(org.auth)).status).toBe(409);

    const stale = await insertEvent(org.id, { status: "DRAFT", startsAt: hoursFromNow(-3), endsAt: hoursFromNow(5) });
    expect((await api().post(`/api/events/${stale.id}/publish`).set(org.auth)).status).toBe(400);
  });

  it("cancels an event, tells attendees, and blocks new registrations", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { isFeatured: true });
    const user = await createUser();
    await register(user, event.id).expect(201);

    const res = await api().post(`/api/events/${event.id}/cancel`).set(org.auth).send({ reason: "Venue flooded" });
    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ status: "CANCELLED", isFeatured: false, registrationState: "CANCELLED" });
    const n = await prisma.notification.findFirstOrThrow({ where: { userId: user.id, type: "EVENT_CANCELLED" } });
    expect(n.body).toContain("Venue flooded");
    expect((await api().post(`/api/events/${event.id}/cancel`).set(org.auth)).status).toBe(409);
    expect((await register(await createUser(), event.id)).status).toBe(409);
    expect((await api().get("/api/events")).body.total).toBe(0);
  });

  it("deletes drafts and cancelled events, but makes you cancel one with attendees first", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id);
    await register(await createUser(), event.id).expect(201);
    expect((await api().delete(`/api/events/${event.id}`).set(org.auth)).status).toBe(409);
    await api().post(`/api/events/${event.id}/cancel`).set(org.auth).expect(200);
    await api().delete(`/api/events/${event.id}`).set(org.auth).expect(204);
    expect((await api().get(`/api/events/${event.id}`)).status).toBe(404);

    const draft = await insertEvent(org.id, { status: "DRAFT" });
    await api().delete(`/api/events/${draft.id}`).set(org.auth).expect(204);
  });

  it("lists an organiser's own events (admins see all) with status filter", async () => {
    const org = await createUser("ORGANIZER");
    const other = await createUser("ORGANIZER");
    await insertEvent(org.id, { title: "Mine draft", status: "DRAFT" });
    await insertEvent(org.id, { title: "Mine live" });
    await insertEvent(other.id, { title: "Theirs" });

    const mine = await api().get("/api/events/mine").set(org.auth);
    expect(mine.body.items.map((e: { title: string }) => e.title).sort()).toEqual(["Mine draft", "Mine live"]);
    const drafts = await api().get("/api/events/mine?status=DRAFT").set(org.auth);
    expect(drafts.body.items.map((e: { title: string }) => e.title)).toEqual(["Mine draft"]);
    const admin = await createUser("ADMIN");
    expect((await api().get("/api/events/mine").set(admin.auth)).body.total).toBe(3);
    expect((await api().get("/api/events/mine").set((await createUser()).auth)).status).toBe(403);
  });
});
