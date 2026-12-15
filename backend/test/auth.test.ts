import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { sha256 } from "../src/lib/security.js";
import { PASSWORD, api, createUser, refreshCookie } from "./helpers.js";

const newUser = { name: "Amina Otieno", email: "Amina@Example.com", password: "Secur3pass" };

describe("POST /api/auth/register", () => {
  it("creates an attendee account, returns a token and sets an httpOnly refresh cookie", async () => {
    const res = await api().post("/api/auth/register").send(newUser);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: "Amina Otieno", email: "amina@example.com", role: "USER", isActive: true });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.accessToken).toBe("string");
    const cookie = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("eh_refresh="))!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/api\/auth/);
  });

  it("lets people sign up as organisers but never as admins", async () => {
    const organiser = await api().post("/api/auth/register").send({ ...newUser, accountType: "ORGANIZER" });
    expect(organiser.status).toBe(201);
    expect(organiser.body.user.role).toBe("ORGANIZER");

    const admin = await api().post("/api/auth/register").send({ ...newUser, email: "x@example.com", accountType: "ADMIN" });
    expect(admin.status).toBe(400);
    const sneaky = await api().post("/api/auth/register").send({ ...newUser, email: "y@example.com", role: "ADMIN" });
    expect(sneaky.status).toBe(201);
    expect(sneaky.body.user.role).toBe("USER");
  });

  it("rejects a duplicate email regardless of case", async () => {
    await api().post("/api/auth/register").send(newUser).expect(201);
    const res = await api().post("/api/auth/register").send({ ...newUser, email: "AMINA@example.com" });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already exists/);
  });

  it("validates every field with readable messages", async () => {
    const res = await api().post("/api/auth/register").send({ name: "A", email: "not-an-email", password: "short" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(res.body.error.details.fields).sort()).toEqual(["email", "name", "password"]);

    const noDigit = await api().post("/api/auth/register").send({ ...newUser, password: "onlyletters" });
    expect(noDigit.body.error.details.fields.password).toMatch(/letter and one number/);
  });

  it("returns 400 for a missing body", async () => {
    const res = await api().post("/api/auth/register");
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  it("signs in with the right password, case-insensitive email", async () => {
    const user = await createUser("USER", { email: "login@example.com" });
    const res = await api().post("/api/auth/login").send({ email: " LOGIN@example.com ", password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
    expect(res.body.accessToken).toBeTruthy();
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await createUser("USER", { email: "login@example.com" });
    const wrong = await api().post("/api/auth/login").send({ email: "login@example.com", password: "Wrongpass1" });
    const unknown = await api().post("/api/auth/login").send({ email: "nobody@example.com", password: "Wrongpass1" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it("refuses deactivated accounts", async () => {
    await createUser("USER", { email: "off@example.com", isActive: false });
    const res = await api().post("/api/auth/login").send({ email: "off@example.com", password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/deactivated/);
  });

  it("rate-limits repeated attempts for the same email", async () => {
    await createUser("USER", { email: "brute@example.com" });
    for (let i = 0; i < 10; i++) {
      await api().post("/api/auth/login").send({ email: "brute@example.com", password: "Wrongpass1" }).expect(401);
    }
    const blocked = await api().post("/api/auth/login").send({ email: "brute@example.com", password: PASSWORD });
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers["retry-after"])).toBeGreaterThan(0);
  });
});

describe("session refresh and logout", () => {
  it("rotates the refresh token and issues a new access token", async () => {
    const reg = await api().post("/api/auth/register").send(newUser);
    const first = refreshCookie(reg);
    const res = await api().post("/api/auth/refresh").set("Cookie", first);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("amina@example.com");
    expect(res.body.accessToken).toBeTruthy();
    expect(refreshCookie(res)).not.toBe(first);
  });

  it("treats replay of a long-rotated token as theft and ends the whole session family", async () => {
    const reg = await api().post("/api/auth/register").send(newUser);
    const first = refreshCookie(reg);
    const rotated = await api().post("/api/auth/refresh").set("Cookie", first);
    const second = refreshCookie(rotated);
    // Age the revoked token past the concurrency grace window.
    await prisma.refreshToken.updateMany({ where: { rotatedAt: { not: null } }, data: { rotatedAt: new Date(Date.now() - 60_000) } });

    const replay = await api().post("/api/auth/refresh").set("Cookie", first);
    expect(replay.status).toBe(401);
    const legit = await api().post("/api/auth/refresh").set("Cookie", second);
    expect(legit.status).toBe(401);
  });

  it("tolerates two tabs refreshing with the same token at once", async () => {
    const reg = await api().post("/api/auth/register").send(newUser);
    const cookie = refreshCookie(reg);
    const [a, b] = await Promise.all([
      api().post("/api/auth/refresh").set("Cookie", cookie),
      api().post("/api/auth/refresh").set("Cookie", cookie),
    ]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
  });

  it("returns 401 without a cookie and with a garbage cookie", async () => {
    expect((await api().post("/api/auth/refresh")).status).toBe(401);
    expect((await api().post("/api/auth/refresh").set("Cookie", "eh_refresh=garbage")).status).toBe(401);
  });

  it("logout revokes the session so the cookie no longer works", async () => {
    const reg = await api().post("/api/auth/register").send(newUser);
    const cookie = refreshCookie(reg);
    await api().post("/api/auth/logout").set("Cookie", cookie).expect(204);
    expect((await api().post("/api/auth/refresh").set("Cookie", cookie)).status).toBe(401);
    // Logging out twice, or with no session, is harmless.
    await api().post("/api/auth/logout").expect(204);
  });
});

describe("access tokens", () => {
  it("rejects malformed, forged and expired-user tokens", async () => {
    expect((await api().get("/api/users/me").set("Authorization", "Token abc")).status).toBe(401);
    expect((await api().get("/api/users/me").set("Authorization", "Bearer not.a.jwt")).status).toBe(401);
    const user = await createUser();
    await prisma.user.delete({ where: { id: user.id } });
    expect((await api().get("/api/users/me").set(user.auth)).status).toBe(401);
  });
});

describe("password reset", () => {
  it("answers identically for known and unknown emails, and only queues a token for real accounts", async () => {
    await createUser("USER", { email: "reset@example.com" });
    const known = await api().post("/api/auth/forgot-password").send({ email: "reset@example.com" });
    const unknown = await api().post("/api/auth/forgot-password").send({ email: "ghost@example.com" });
    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(known.body).toEqual(unknown.body);
    expect(await prisma.passwordResetToken.count()).toBe(1);
  });

  it("resets the password with a valid token exactly once and signs out other sessions", async () => {
    const user = await createUser("USER", { email: "reset@example.com" });
    const login = await api().post("/api/auth/login").send({ email: "reset@example.com", password: PASSWORD });
    const cookie = refreshCookie(login);

    const token = "known-reset-token-for-test-0123456789";
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60_000) },
    });
    await api().post("/api/auth/reset-password").send({ token, password: "Brandnew1" }).expect(204);

    expect((await api().post("/api/auth/login").send({ email: "reset@example.com", password: PASSWORD })).status).toBe(401);
    expect((await api().post("/api/auth/login").send({ email: "reset@example.com", password: "Brandnew1" })).status).toBe(200);
    expect((await api().post("/api/auth/refresh").set("Cookie", cookie)).status).toBe(401);

    const reuse = await api().post("/api/auth/reset-password").send({ token, password: "Another12" });
    expect(reuse.status).toBe(400);
  });

  it("rejects expired and unknown tokens", async () => {
    const user = await createUser();
    const token = "expired-reset-token-for-test-0123456789";
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() - 1000) },
    });
    expect((await api().post("/api/auth/reset-password").send({ token, password: "Brandnew1" })).status).toBe(400);
    expect((await api().post("/api/auth/reset-password").send({ token: "nope-nope-nope", password: "Brandnew1" })).status).toBe(400);
  });
});
