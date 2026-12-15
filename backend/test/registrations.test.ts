import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { api, createUser, hoursFromNow, insertEvent, register } from "./helpers.js";

describe("registering for an event", () => {
  it("issues a ticket and an in-app confirmation", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { capacity: 5 });
    const user = await createUser();
    const res = await register(user, event.id);
    expect(res.status).toBe(201);
    expect(res.body.registration).toMatchObject({ status: "CONFIRMED", attendee: { id: user.id } });
    expect(res.body.registration.ticketCode).toMatch(/^EH-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    expect(res.body.registration.event.spotsLeft).toBe(4);
    const n = await prisma.notification.findFirstOrThrow({ where: { userId: user.id } });
    expect(n).toMatchObject({ type: "REGISTRATION_CONFIRMED", link: `/tickets/${res.body.registration.id}` });
  });

  it("refuses duplicates, the organiser, drafts, and closed events", async () => {
    const org = await createUser("ORGANIZER");
    const user = await createUser();
    const event = await insertEvent(org.id);
    await register(user, event.id).expect(201);
    expect((await register(user, event.id)).status).toBe(409);
    expect((await register(org, event.id)).status).toBe(409);

    const draft = await insertEvent(org.id, { status: "DRAFT" });
    expect((await register(user, draft.id)).status).toBe(404);

    const closed = await insertEvent(org.id, { registrationDeadline: hoursFromNow(-1) });
    expect((await register(user, closed.id)).body.error.message).toMatch(/closed/);

    const started = await insertEvent(org.id, { startsAt: hoursFromNow(-1), endsAt: hoursFromNow(2) });
    expect((await register(user, started.id)).body.error.message).toMatch(/started/);

    const ended = await insertEvent(org.id, { startsAt: hoursFromNow(-5), endsAt: hoursFromNow(-2) });
    expect((await register(user, ended.id)).body.error.message).toMatch(/ended/);

    expect((await api().post(`/api/events/${event.id}/register`)).status).toBe(401);
    expect((await register(user, "00000000-0000-4000-8000-000000000000")).status).toBe(404);
  });

  it("never oversells capacity under concurrent sign-ups", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { capacity: 3 });
    const users = await Promise.all(Array.from({ length: 10 }, () => createUser()));
    const results = await Promise.all(users.map((u) => register(u, event.id)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409).every((r) => /full/.test(r.body.error.message))).toBe(true);
    expect(await prisma.registration.count({ where: { eventId: event.id, status: "CONFIRMED" } })).toBe(3);
    expect((await api().get(`/api/events/${event.id}`)).body.event.registrationState).toBe("FULL");
  });

  it("lets attendees cancel and re-register with a fresh ticket", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id, { capacity: 1 });
    const user = await createUser();
    const first = await register(user, event.id);
    await api().delete(`/api/events/${event.id}/register`).set(user.auth).expect(204);
    expect((await api().delete(`/api/events/${event.id}/register`).set(user.auth)).status).toBe(404);

    // The freed place is available to someone else…
    const other = await createUser();
    await register(other, event.id).expect(201);
    expect((await register(user, event.id)).status).toBe(409);
    await api().delete(`/api/events/${event.id}/register`).set(other.auth).expect(204);

    // …and the original attendee can come back with a new code.
    const again = await register(user, event.id);
    expect(again.status).toBe(200);
    expect(again.body.registration.ticketCode).not.toBe(first.body.registration.ticketCode);
  });

  it("does not allow cancelling after the start or after check-in", async () => {
    const org = await createUser("ORGANIZER");
    const user = await createUser();
    const event = await insertEvent(org.id);
    const reg = await register(user, event.id);
    await prisma.registration.update({ where: { id: reg.body.registration.id }, data: { checkedInAt: new Date() } });
    expect((await api().delete(`/api/events/${event.id}/register`).set(user.auth)).status).toBe(409);

    const started = await insertEvent(org.id, { startsAt: hoursFromNow(-1), endsAt: hoursFromNow(1) });
    await prisma.registration.create({ data: { eventId: started.id, userId: user.id, ticketCode: "EH-TEST-AAAA" } });
    expect((await api().delete(`/api/events/${started.id}/register`).set(user.auth)).status).toBe(409);
  });
});

describe("my tickets", () => {
  it("lists upcoming and past tickets separately and shows one ticket to its owner and the organiser only", async () => {
    const org = await createUser("ORGANIZER");
    const user = await createUser();
    const upcoming = await insertEvent(org.id, { title: "Upcoming one" });
    const past = await insertEvent(org.id, { title: "Past one", startsAt: hoursFromNow(-10), endsAt: hoursFromNow(-8) });
    const reg = await register(user, upcoming.id);
    await prisma.registration.create({ data: { eventId: past.id, userId: user.id, ticketCode: "EH-PAST-AAAA" } });

    const up = await api().get("/api/registrations/mine").set(user.auth);
    expect(up.body.items.map((r: { event: { title: string } }) => r.event.title)).toEqual(["Upcoming one"]);
    const old = await api().get("/api/registrations/mine?when=past").set(user.auth);
    expect(old.body.items.map((r: { event: { title: string } }) => r.event.title)).toEqual(["Past one"]);

    const id = reg.body.registration.id;
    expect((await api().get(`/api/registrations/${id}`).set(user.auth)).status).toBe(200);
    expect((await api().get(`/api/registrations/${id}`).set(org.auth)).status).toBe(200);
    expect((await api().get(`/api/registrations/${id}`).set((await createUser()).auth)).status).toBe(403);
    expect((await api().get("/api/registrations/not-a-uuid").set(user.auth)).status).toBe(404);
    expect((await api().get("/api/registrations/mine")).status).toBe(401);
  });
});

describe("attendees and check-in", () => {
  async function setup() {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id);
    const alice = await createUser("USER", { name: "Alice Wanjiru" });
    const bob = await createUser("USER", { name: "=HYPERLINK(evil)" });
    const a = await register(alice, event.id);
    const b = await register(bob, event.id);
    return { org, event, alice, bob, aliceCode: a.body.registration.ticketCode as string, bobReg: b.body.registration };
  }

  it("lists attendees with a summary and search, for the organiser only", async () => {
    const { org, event, alice } = await setup();
    const res = await api().get(`/api/events/${event.id}/attendees`).set(org.auth);
    expect(res.status).toBe(200);
    expect(res.body.summary).toEqual({ confirmed: 2, checkedIn: 0, cancelled: 0 });
    expect(res.body.items).toHaveLength(2);
    const search = await api().get(`/api/events/${event.id}/attendees?q=wanjiru`).set(org.auth);
    expect(search.body.items.map((i: { user: { id: string } }) => i.user.id)).toEqual([alice.id]);
    expect((await api().get(`/api/events/${event.id}/attendees`).set(alice.auth)).status).toBe(403);
  });

  it("exports a CSV that is safe to open in a spreadsheet", async () => {
    const { org, event } = await setup();
    const res = await api().get(`/api/events/${event.id}/attendees.csv`).set(org.auth);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/csv/);
    expect(res.headers["content-disposition"]).toMatch(/attachment/);
    const lines = res.text.replace(/^\uFEFF/, "").trim().split("\r\n");
    expect(lines[0]).toBe('"Name","Email","Ticket code","Status","Registered at","Checked in at"');
    expect(lines).toHaveLength(3);
    expect(res.text).toContain(`"'=HYPERLINK(evil)"`);
  });

  it("checks a ticket in once, accepting codes with or without the prefix", async () => {
    const { org, event, aliceCode } = await setup();
    const res = await api().post(`/api/events/${event.id}/check-in`).set(org.auth).send({ ticketCode: aliceCode.slice(3).toLowerCase() });
    expect(res.status).toBe(200);
    expect(res.body.attendee.checkedInAt).toBeTruthy();
    const twice = await api().post(`/api/events/${event.id}/check-in`).set(org.auth).send({ ticketCode: aliceCode });
    expect(twice.status).toBe(409);
    expect(twice.body.error.message).toMatch(/already checked in/);
    expect((await api().post(`/api/events/${event.id}/check-in`).set(org.auth).send({ ticketCode: "EH-ZZZZ-ZZZZ" })).status).toBe(404);
    expect((await api().post(`/api/events/${event.id}/check-in`).set(org.auth).send({})).status).toBe(400);
  });

  it("refuses cancelled tickets and other organisers, and can undo a check-in", async () => {
    const { org, event, bob, bobReg, aliceCode } = await setup();
    await api().delete(`/api/events/${event.id}/register`).set(bob.auth).expect(204);
    expect((await api().post(`/api/events/${event.id}/check-in`).set(org.auth).send({ ticketCode: bobReg.ticketCode })).status).toBe(409);

    const stranger = await createUser("ORGANIZER");
    expect((await api().post(`/api/events/${event.id}/check-in`).set(stranger.auth).send({ ticketCode: aliceCode })).status).toBe(403);

    const done = await api().post(`/api/events/${event.id}/check-in`).set(org.auth).send({ ticketCode: aliceCode });
    await api().delete(`/api/events/${event.id}/check-in/${done.body.attendee.id}`).set(org.auth).expect(204);
    expect((await api().delete(`/api/events/${event.id}/check-in/${done.body.attendee.id}`).set(org.auth)).status).toBe(404);
    const summary = await api().get(`/api/events/${event.id}/attendees`).set(org.auth);
    expect(summary.body.summary).toEqual({ confirmed: 1, checkedIn: 0, cancelled: 1 });
  });
});
