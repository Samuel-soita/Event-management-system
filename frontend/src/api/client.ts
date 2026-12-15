import type { AuthResponse } from "./types";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const BASE = "/api";

let accessToken: string | null = null;

export const getAccessToken = () => accessToken;
let refreshInFlight: Promise<AuthResponse | null> | null = null;
const sessionListeners = new Set<(session: AuthResponse | null) => void>();

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

/** Notified when a refresh succeeds or the session is lost, so the UI can follow. */
export function onSessionChange(listener: (session: AuthResponse | null) => void): () => void {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}

async function parseError(res: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }
  const err = (body as { error?: { code?: string; message?: string; details?: { fields?: Record<string, string> } } } | undefined)?.error;
  const fallback =
    res.status >= 500
      ? "Something went wrong on our side. Please try again."
      : res.status === 429
        ? "Too many requests. Please wait a moment and try again."
        : `Request failed (${res.status})`;
  return new ApiError(res.status, err?.code ?? "HTTP_ERROR", err?.message ?? fallback, err?.details?.fields ?? {});
}

/**
 * Exchanges the httpOnly refresh cookie for a new access token.
 * Concurrent callers share one request, so a burst of 401s triggers a single refresh.
 */
export function refreshSession(): Promise<AuthResponse | null> {
  refreshInFlight ??= (async () => {
    try {
      for (let attempt = 0; ; attempt++) {
        let res: Response | null = null;
        try {
          res = await fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "same-origin" });
        } catch {
          res = null; // network failure
        }
        if (res?.ok) {
          const session = (await res.json()) as AuthResponse;
          setAccessToken(session.accessToken);
          sessionListeners.forEach((l) => l(session));
          return session;
        }
        if (res && !SERVER_WAKING.has(res.status)) {
          // The server answered: the session is gone.
          setAccessToken(null);
          sessionListeners.forEach((l) => l(null));
          return null;
        }
        // Unreachable or still starting (a sleeping server can take up to a minute): try again before giving up.
        // Giving up keeps the current state, so the next request will try again.
        const delay = REFRESH_RETRY_DELAYS_MS[attempt];
        if (delay === undefined) return null;
        await new Promise((r) => setTimeout(r, delay));
      }
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/** Statuses a proxy returns while the API is down or still starting. */
export const SERVER_WAKING = new Set([502, 503, 504]);
const REFRESH_RETRY_DELAYS_MS = [2_000, 4_000, 8_000, 15_000];

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  /** Return the raw Response (for file downloads). */
  raw?: boolean;
}

export function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  }
  const qs = params.toString();
  return `${BASE}${path}${qs ? `?${qs}` : ""}`;
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  return fetch(buildUrl(path, opts.query), {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
    signal: opts.signal,
  });
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await send(path, opts);
    // Expired access token: refresh once and replay. Auth endpoints manage their own session.
    if (res.status === 401 && accessToken && !path.startsWith("/auth/")) {
      const session = await refreshSession();
      if (session) res = await send(path, opts);
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK", "Cannot reach the server. Check your connection and try again.");
  }
  if (!res.ok) throw await parseError(res);
  if (opts.raw) return res as unknown as T;
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Downloads an authenticated file (e.g. CSV export) and hands it to the browser. */
export async function download(path: string, fallbackName: string): Promise<void> {
  const res = await request<Response>(path, { raw: true });
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const name = /filename="([^"]+)"/.exec(disposition)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
