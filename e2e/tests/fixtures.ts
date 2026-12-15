import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const ADMIN = {
  email: process.env["E2E_ADMIN_EMAIL"] ?? "e2e-admin@eventhub.test",
  name: "E2E Admin",
  password: process.env["E2E_ADMIN_PASSWORD"] ?? "AdminPass123",
};

export const MAILPIT = process.env["E2E_MAILPIT_URL"] ?? "http://localhost:58025";
export const PASSWORD = "Passw0rd123";

export const unique = (label: string) => `${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export interface Account {
  id: string;
  name: string;
  email: string;
  password: string;
  token: string;
}

/** Creates an account through the public API (fast), for tests that are not about sign-up itself. */
export async function createAccount(request: APIRequestContext, kind: "USER" | "ORGANIZER" = "USER", name?: string): Promise<Account> {
  const email = `${unique(kind.toLowerCase())}@example.com`;
  const displayName = name ?? `${kind === "ORGANIZER" ? "Olivia Organiser" : "Arthur Attendee"} ${Math.floor(Math.random() * 1000)}`;
  const res = await request.post("/api/auth/register", { data: { name: displayName, email, password: PASSWORD, accountType: kind } });
  expect(res.status(), await res.text()).toBe(201);
  const body = (await res.json()) as { user: { id: string }; accessToken: string };
  return { id: body.user.id, name: displayName, email, password: PASSWORD, token: body.accessToken };
}

export async function apiLogin(request: APIRequestContext, email: string, password: string): Promise<string> {
  const res = await request.post("/api/auth/login", { data: { email, password } });
  expect(res.status(), await res.text()).toBe(200);
  return ((await res.json()) as { accessToken: string }).accessToken;
}

const inHours = (h: number) => new Date(Date.now() + h * 3600 * 1000).toISOString();

export async function createEvent(
  request: APIRequestContext,
  organizer: Account,
  overrides: Record<string, unknown> = {},
): Promise<{ id: string; title: string }> {
  const title = (overrides["title"] as string | undefined) ?? `E2E ${unique("event")}`;
  const res = await request.post("/api/events", {
    headers: { Authorization: `Bearer ${organizer.token}` },
    data: {
      title,
      description: "An end-to-end test event with talks, workshops and plenty of networking.",
      category: "WORKSHOP",
      venue: "iHub",
      city: "Nairobi",
      country: "Kenya",
      startsAt: inHours(72),
      endsAt: inHours(76),
      capacity: 50,
      tags: ["e2e"],
      publish: true,
      ...overrides,
    },
  });
  expect(res.status(), await res.text()).toBe(201);
  const body = (await res.json()) as { event: { id: string; title: string } };
  return body.event;
}

/** Signs in through the real form. */
export async function uiLogin(page: Page, email: string, password: string, next?: string): Promise<void> {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
}

/** Waits for an email to arrive in Mailpit and returns its plain-text body. */
export async function waitForEmail(request: APIRequestContext, to: string, subjectIncludes: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    if (res.ok()) {
      const data = (await res.json()) as { messages: { ID: string; Subject: string }[] };
      const msg = data.messages.find((m) => m.Subject.includes(subjectIncludes));
      if (msg) {
        const full = await request.get(`${MAILPIT}/api/v1/message/${msg.ID}`);
        return ((await full.json()) as { Text: string }).Text;
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email "${subjectIncludes}" for ${to}`);
}
