import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, buildUrl, getAccessToken, refreshSession, request, setAccessToken } from "./client";

const json = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("api client", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken(null);
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("builds URLs and drops empty query values", () => {
    expect(buildUrl("/events", { q: "jazz night", page: 2, city: "", category: undefined, featured: false })).toBe(
      "/api/events?q=jazz+night&page=2&featured=false",
    );
  });

  it("sends the bearer token and JSON body", async () => {
    setAccessToken("abc");
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    await request("/things", { method: "POST", body: { a: 1 } });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/things");
    expect((init!.headers as Record<string, string>)["Authorization"]).toBe("Bearer abc");
    expect(init!.body).toBe('{"a":1}');
  });

  it("turns error bodies into ApiError with field messages", async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, { error: { code: "VALIDATION_ERROR", message: "Some fields are invalid", details: { fields: { email: "Bad email" } } } }),
    );
    const err = await request("/x").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 400, code: "VALIDATION_ERROR", message: "Some fields are invalid", fields: { email: "Bad email" } });
  });

  it("reports network failures in plain language", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(request("/x")).rejects.toMatchObject({ status: 0, code: "NETWORK" });
  });

  it("refreshes once on 401 and replays the request with the new token", async () => {
    setAccessToken("expired");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: { code: "UNAUTHORIZED", message: "expired" } }))
      .mockResolvedValueOnce(json(200, { accessToken: "fresh", user: { id: "u1" } }))
      .mockResolvedValueOnce(json(200, { value: 42 }));
    await expect(request<{ value: number }>("/me")).resolves.toEqual({ value: 42 });
    expect(fetchMock.mock.calls[1]![0]).toBe("/api/auth/refresh");
    expect((fetchMock.mock.calls[2]![1]!.headers as Record<string, string>)["Authorization"]).toBe("Bearer fresh");
  });

  it("shares one refresh between concurrent 401s", async () => {
    setAccessToken("expired");
    let refreshCalls = 0;
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/auth/refresh") {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 10));
        return json(200, { accessToken: "fresh", user: { id: "u1" } });
      }
      const auth = (init?.headers as Record<string, string>)["Authorization"];
      return auth === "Bearer fresh" ? json(200, { url }) : json(401, { error: { code: "UNAUTHORIZED", message: "expired" } });
    });
    const results = await Promise.all([request("/a"), request("/b"), request("/c")]);
    expect(results).toEqual([{ url: "/api/a" }, { url: "/api/b" }, { url: "/api/c" }]);
    expect(refreshCalls).toBe(1);
  });

  it("gives up with the original 401 when the refresh fails", async () => {
    setAccessToken("expired");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: { code: "UNAUTHORIZED", message: "Session expired" } }))
      .mockResolvedValueOnce(json(401, { error: { code: "UNAUTHORIZED", message: "No session" } }));
    await expect(request("/me")).rejects.toMatchObject({ status: 401, message: "Session expired" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps retrying the session refresh while the server is waking up", async () => {
    vi.useFakeTimers();
    try {
      fetchMock
        .mockResolvedValueOnce(new Response(null, { status: 504 }))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValueOnce(json(200, { accessToken: "fresh", user: { id: "u1" } }));
      const pending = refreshSession();
      await vi.advanceTimersByTimeAsync(6_000);
      await expect(pending).resolves.toMatchObject({ accessToken: "fresh" });
      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(getAccessToken()).toBe("fresh");
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not sign out when the server stays unreachable", async () => {
    vi.useFakeTimers();
    try {
      setAccessToken("current");
      fetchMock.mockResolvedValue(new Response(null, { status: 503 }));
      const pending = refreshSession();
      await vi.advanceTimersByTimeAsync(60_000);
      await expect(pending).resolves.toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(5);
      expect(getAccessToken()).toBe("current");
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns undefined for 204 responses", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(request("/x", { method: "DELETE" })).resolves.toBeUndefined();
  });
});
