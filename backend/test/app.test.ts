import { describe, expect, it } from "vitest";
import { api } from "./helpers.js";

describe("platform behaviour", () => {
  it("reports health of the database and Redis", async () => {
    const res = await api().get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", checks: { database: "ok", redis: "ok" } });
  });

  it("answers unknown routes with a JSON 404, inside and outside /api", async () => {
    const inside = await api().get("/api/does-not-exist?x=1");
    expect(inside.status).toBe(404);
    expect(inside.body.error).toEqual({ code: "NOT_FOUND", message: "No route for GET /api/does-not-exist" });
    expect((await api().get("/elsewhere")).status).toBe(404);
    expect((await api().put("/api/events")).status).toBe(404);
  });

  it("rejects malformed JSON and oversized bodies cleanly", async () => {
    const bad = await api().post("/api/auth/login").set("Content-Type", "application/json").send("{oops");
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe("INVALID_JSON");
    const big = await api().post("/api/auth/login").send({ email: "a@b.co", password: "x".repeat(200_000) });
    expect(big.status).toBe(413);
  });

  it("sets security headers and request ids, and hides the framework", async () => {
    const res = await api().get("/api/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-request-id"]).toMatch(/^[\w-]+$/);
    const echoed = await api().get("/api/health").set("X-Request-Id", "trace-123");
    expect(echoed.headers["x-request-id"]).toBe("trace-123");
  });

  it("allows configured browser origins only", async () => {
    const allowed = await api().options("/api/events").set("Origin", "http://allowed.test").set("Access-Control-Request-Method", "POST");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://allowed.test");
    expect(allowed.headers["access-control-allow-credentials"]).toBe("true");
    const denied = await api().get("/api/events").set("Origin", "http://evil.test");
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
