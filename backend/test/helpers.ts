import request from "supertest";
import type { Role } from "../src/generated/prisma/client.js";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword, signAccessToken } from "../src/lib/security.js";

export const app = createApp();
export const api = () => request(app);

export const PASSWORD = "Passw0rd!";
let counter = 0;

export interface TestUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  token: string;
  auth: { Authorization: string };
}

export async function createUser(role: Role = "USER", overrides: { email?: string; name?: string; isActive?: boolean } = {}): Promise<TestUser> {
  counter += 1;
  const user = await prisma.user.create({
    data: {
      email: overrides.email ?? `user${counter}-${Date.now()}@example.com`,
      name: overrides.name ?? `Test ${role.toLowerCase()} ${counter}`,
      role,
      isActive: overrides.isActive ?? true,
      passwordHash: await hashPassword(PASSWORD),
    },
  });
  const token = signAccessToken({ sub: user.id, role: user.role });
  return { id: user.id, email: user.email, name: user.name, role: user.role, token, auth: { Authorization: `Bearer ${token}` } };
}

const HOUR = 3600 * 1000;
export const hoursFromNow = (h: number) => new Date(Date.now() + h * HOUR);

export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    title: "Nairobi Tech Summit",
    description: "A full day of talks and workshops on cloud, data and product engineering.",
    category: "CONFERENCE",
    venue: "KICC",
    city: "Nairobi",
    country: "Kenya",
    startsAt: hoursFromNow(72).toISOString(),
    endsAt: hoursFromNow(80).toISOString(),
    capacity: 100,
    tags: ["Tech", "cloud"],
    ...overrides,
  };
}

/** Inserts an event directly, bypassing API rules, so tests can create past or edge-case events. */
export async function insertEvent(organizerId: string, overrides: Partial<Parameters<typeof prisma.event.create>[0]["data"]> = {}) {
  return prisma.event.create({
    data: {
      organizerId,
      title: "Inserted event",
      description: "An event inserted directly for testing purposes only.",
      category: "MEETUP",
      venue: "Sarit Centre",
      city: "Nairobi",
      country: "Kenya",
      startsAt: hoursFromNow(48),
      endsAt: hoursFromNow(50),
      status: "PUBLISHED",
      publishedAt: new Date(),
      ...overrides,
    } as Parameters<typeof prisma.event.create>[0]["data"],
  });
}

export function register(user: TestUser, eventId: string) {
  return api().post(`/api/events/${eventId}/register`).set(user.auth);
}

/** Extracts the refresh cookie pair ("eh_refresh=…") from a response. */
export function refreshCookie(res: request.Response): string {
  const raw = res.headers["set-cookie"] as unknown as string[] | undefined;
  const cookie = raw?.find((c) => c.startsWith("eh_refresh="));
  if (!cookie) throw new Error("no refresh cookie set");
  return cookie.split(";")[0]!;
}
