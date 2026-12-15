import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { PASSWORD, api, createUser, insertEvent, refreshCookie, register } from "./helpers.js";

describe("admin access", () => {
  it("is admin-only", async () => {
    expect((await api().get("/api/admin/stats")).status).toBe(401);
    expect((await api().get("/api/admin/stats").set((await createUser("ORGANIZER")).auth)).status).toBe(403);
    expect((await api().get("/api/admin/users").set((await createUser("USER")).auth)).status).toBe(403);
  });
});

describe("GET /api/admin/stats", () => {
  it("summarises users, events and registrations", async () => {
    const admin = await createUser("ADMIN");
    const org = await createUser("ORGANIZER");
    const users = [await createUser(), await createUser()];
    const popular = await insertEvent(org.id, { title: "Popular", capacity: 10 });
    await insertEvent(org.id, { title: "Draft", status: "DRAFT" });
    await insertEvent(org.id, { title: "Cancelled", status: "CANCELLED" });
    for (const u of users) await register(u, popular.id).expect(201);
    await prisma.registration.updateMany({ where: { userId: users[0]!.id }, data: { checkedInAt: new Date() } });

    const res = await api().get("/api/admin/stats").set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.users).toMatchObject({ total: 4, byRole: { USER: 2, ORGANIZER: 1, ADMIN: 1 }, newLast30Days: 4 });
    expect(res.body.events).toEqual({ byStatus: { DRAFT: 1, PUBLISHED: 1, CANCELLED: 1 }, upcoming: 1 });
    expect(res.body.registrations).toEqual({ confirmed: 2, checkedIn: 1, newLast30Days: 2 });
    expect(res.body.topUpcomingEvents[0]).toMatchObject({ title: "Popular", registeredCount: 2, capacity: 10 });
  });
});

describe("managing users", () => {
  it("searches and filters users", async () => {
    const admin = await createUser("ADMIN");
    await createUser("ORGANIZER", { name: "Grace Organiser" });
    await createUser("USER", { name: "Peter Attendee" });
    const byName = await api().get("/api/admin/users?q=grace").set(admin.auth);
    expect(byName.body.items.map((u: { name: string }) => u.name)).toEqual(["Grace Organiser"]);
    const byRole = await api().get("/api/admin/users?role=USER").set(admin.auth);
    expect(byRole.body.items.map((u: { name: string }) => u.name)).toEqual(["Peter Attendee"]);
    expect(byRole.body.items[0].passwordHash).toBeUndefined();
  });

  it("changes roles and tells the user", async () => {
    const admin = await createUser("ADMIN");
    const user = await createUser();
    const res = await api().patch(`/api/admin/users/${user.id}`).set(admin.auth).send({ role: "ORGANIZER" });
    expect(res.body.user.role).toBe("ORGANIZER");
    expect(await prisma.notification.count({ where: { userId: user.id, type: "ROLE_CHANGED" } })).toBe(1);
    // The new role applies to the very next request, with the old token.
    expect((await api().get("/api/events/mine").set(user.auth)).status).toBe(200);
  });

  it("deactivating a user ends their sessions immediately", async () => {
    const admin = await createUser("ADMIN");
    const user = await createUser("USER", { email: "victim@example.com" });
    const cookie = refreshCookie(await api().post("/api/auth/login").send({ email: "victim@example.com", password: PASSWORD }));
    await api().patch(`/api/admin/users/${user.id}`).set(admin.auth).send({ isActive: false }).expect(200);
    expect((await api().get("/api/users/me").set(user.auth)).status).toBe(401);
    expect((await api().post("/api/auth/refresh").set("Cookie", cookie)).status).toBe(401);
    expect((await api().post("/api/auth/login").send({ email: "victim@example.com", password: PASSWORD })).status).toBe(401);
    await api().patch(`/api/admin/users/${user.id}`).set(admin.auth).send({ isActive: true }).expect(200);
    expect((await api().post("/api/auth/login").send({ email: "victim@example.com", password: PASSWORD })).status).toBe(200);
  });

  it("refuses self-changes, unknown users, invalid roles, and demoting organisers with live events", async () => {
    const admin = await createUser("ADMIN");
    expect((await api().patch(`/api/admin/users/${admin.id}`).set(admin.auth).send({ role: "USER" })).status).toBe(400);
    expect((await api().patch("/api/admin/users/00000000-0000-4000-8000-000000000000").set(admin.auth).send({ role: "USER" })).status).toBe(404);
    const user = await createUser();
    expect((await api().patch(`/api/admin/users/${user.id}`).set(admin.auth).send({ role: "ROOT" })).status).toBe(400);
    expect((await api().patch(`/api/admin/users/${user.id}`).set(admin.auth).send({})).status).toBe(400);

    const org = await createUser("ORGANIZER");
    await insertEvent(org.id);
    expect((await api().patch(`/api/admin/users/${org.id}`).set(admin.auth).send({ role: "USER" })).status).toBe(409);
  });
});
