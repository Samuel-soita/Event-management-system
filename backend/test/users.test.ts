import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { PASSWORD, api, createUser, insertEvent, refreshCookie } from "./helpers.js";

describe("/api/users/me", () => {
  it("requires sign-in", async () => {
    expect((await api().get("/api/users/me")).status).toBe(401);
  });

  it("returns and updates the profile", async () => {
    const user = await createUser();
    const me = await api().get("/api/users/me").set(user.auth);
    expect(me.body.user).toMatchObject({ id: user.id, email: user.email, role: "USER" });

    const res = await api().patch("/api/users/me").set(user.auth).send({ name: "  New Name  ", email: "NEW@example.com" });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: "New Name", email: "new@example.com" });
  });

  it("rejects a taken email, an empty update and attempts to change role", async () => {
    const user = await createUser();
    const other = await createUser();
    expect((await api().patch("/api/users/me").set(user.auth).send({ email: other.email })).status).toBe(409);
    expect((await api().patch("/api/users/me").set(user.auth).send({})).status).toBe(400);
    const sneaky = await api().patch("/api/users/me").set(user.auth).send({ name: "Still Me", role: "ADMIN" });
    expect(sneaky.body.user.role).toBe("USER");
  });
});

describe("changing password", () => {
  it("needs the current password, then signs out other devices", async () => {
    const user = await createUser("USER", { email: "pw@example.com" });
    const otherDevice = refreshCookie(await api().post("/api/auth/login").send({ email: "pw@example.com", password: PASSWORD }));

    expect((await api().post("/api/users/me/password").set(user.auth).send({ currentPassword: "Wrong1234", newPassword: "Newpass12" })).status).toBe(401);
    expect((await api().post("/api/users/me/password").set(user.auth).send({ currentPassword: PASSWORD, newPassword: "weak" })).status).toBe(400);

    const ok = await api().post("/api/users/me/password").set(user.auth).send({ currentPassword: PASSWORD, newPassword: "Newpass12" });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toBeTruthy();
    expect((await api().post("/api/auth/refresh").set("Cookie", otherDevice)).status).toBe(401);
    expect((await api().post("/api/auth/refresh").set("Cookie", refreshCookie(ok))).status).toBe(200);
    expect((await api().post("/api/auth/login").send({ email: "pw@example.com", password: "Newpass12" })).status).toBe(200);
  });
});

describe("deleting an account", () => {
  it("needs the password and removes the user and their registrations", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id);
    const user = await createUser();
    await api().post(`/api/events/${event.id}/register`).set(user.auth).expect(201);

    expect((await api().delete("/api/users/me").set(user.auth).send({ password: "Wrong1234" })).status).toBe(401);
    await api().delete("/api/users/me").set(user.auth).send({ password: PASSWORD }).expect(204);
    expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull();
    expect(await prisma.registration.count({ where: { userId: user.id } })).toBe(0);
    expect((await api().get("/api/users/me").set(user.auth)).status).toBe(401);
  });

  it("blocks organisers who still own events, and the last admin", async () => {
    const org = await createUser("ORGANIZER");
    await insertEvent(org.id);
    const res = await api().delete("/api/users/me").set(org.auth).send({ password: PASSWORD });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/organise 1 event/);

    const admin = await createUser("ADMIN");
    expect((await api().delete("/api/users/me").set(admin.auth).send({ password: PASSWORD })).status).toBe(409);
    await createUser("ADMIN");
    await api().delete("/api/users/me").set(admin.auth).send({ password: PASSWORD }).expect(204);
  });
});
