import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { api, createUser } from "./helpers.js";

async function seedNotifications(userId: string, n: number) {
  for (let i = 0; i < n; i++) {
    await prisma.notification.create({
      data: { userId, type: "EVENT_UPDATED", title: `Note ${i}`, body: "Body", createdAt: new Date(Date.now() - (n - i) * 1000) },
    });
  }
}

describe("notifications", () => {
  it("lists newest first with unread counts, and filters unread", async () => {
    const user = await createUser();
    await seedNotifications(user.id, 3);
    const res = await api().get("/api/notifications").set(user.auth);
    expect(res.body.items.map((n: { title: string }) => n.title)).toEqual(["Note 2", "Note 1", "Note 0"]);
    expect(res.body.unreadCount).toBe(3);
    expect((await api().get("/api/notifications/unread-count").set(user.auth)).body).toEqual({ unreadCount: 3 });

    const first = res.body.items[0].id;
    const read = await api().post(`/api/notifications/${first}/read`).set(user.auth);
    expect(read.body.notification.readAt).toBeTruthy();
    const unread = await api().get("/api/notifications?unreadOnly=true").set(user.auth);
    expect(unread.body.items).toHaveLength(2);
    expect(unread.body.unreadCount).toBe(2);

    await api().post("/api/notifications/read-all").set(user.auth).expect(204);
    expect((await api().get("/api/notifications/unread-count").set(user.auth)).body.unreadCount).toBe(0);
  });

  it("keeps each user's notifications private", async () => {
    const owner = await createUser();
    const other = await createUser();
    await seedNotifications(owner.id, 1);
    const id = (await prisma.notification.findFirstOrThrow()).id;
    expect((await api().post(`/api/notifications/${id}/read`).set(other.auth)).status).toBe(404);
    expect((await api().delete(`/api/notifications/${id}`).set(other.auth)).status).toBe(404);
    expect((await api().get("/api/notifications").set(other.auth)).body.total).toBe(0);
    await api().delete(`/api/notifications/${id}`).set(owner.auth).expect(204);
    expect((await api().get("/api/notifications")).status).toBe(401);
  });
});
