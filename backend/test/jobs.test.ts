import { describe, expect, it, vi } from "vitest";
import * as mailer from "../src/lib/mailer.js";
import { prisma } from "../src/lib/prisma.js";
import { processJob, sendDueReminders } from "../src/jobs/processor.js";
import { getQueue } from "../src/jobs/queue.js";
import { api, createUser, hoursFromNow, insertEvent, register } from "./helpers.js";

describe("email jobs", () => {
  it("sends to the user's current address and skips deleted or disabled accounts", async () => {
    const spy = vi.spyOn(mailer, "sendMail");
    const user = await createUser();
    const job = { kind: "email" as const, userId: user.id, subject: "Hi", heading: "Hello", paragraphs: ["<b>escaped</b>"] };
    await processJob({ id: "1", data: job });
    expect(spy).toHaveBeenCalledTimes(1);
    const sent = spy.mock.calls[0]![0];
    expect(sent.to).toBe(user.email);
    expect(sent.html).toContain("&lt;b&gt;escaped&lt;/b&gt;");
    expect(sent.text).toContain("<b>escaped</b>");

    await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });
    await processJob({ id: "2", data: job });
    await processJob({ id: "3", data: { ...job, userId: "00000000-0000-4000-8000-000000000000" } });
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it("registering queues a confirmation email job", async () => {
    const org = await createUser("ORGANIZER");
    const event = await insertEvent(org.id);
    const user = await createUser();
    await register(user, event.id).expect(201);
    const jobs = await getQueue().getJobs(["waiting", "delayed", "prioritized"]);
    const email = jobs.find((j) => j.data.kind === "email" && j.data.userId === user.id);
    expect(email?.data).toMatchObject({ kind: "email", subject: expect.stringContaining("Your ticket") });
  });

  it("forgot-password queues a reset email with a working link", async () => {
    await createUser("USER", { email: "forgot@example.com" });
    await api().post("/api/auth/forgot-password").send({ email: "forgot@example.com" }).expect(202);
    const jobs = await getQueue().getJobs(["waiting"]);
    const reset = jobs.find((j) => j.data.kind === "raw-email");
    expect(reset?.data).toMatchObject({ to: "forgot@example.com" });
    const url = reset?.data.kind === "raw-email" ? reset.data.cta?.url : undefined;
    expect(url).toMatch(/^http:\/\/app\.test\/reset-password\?token=/);
    const token = decodeURIComponent(new URL(url!).searchParams.get("token")!);
    await api().post("/api/auth/reset-password").send({ token, password: "Viaemail1" }).expect(204);
  });
});

describe("event reminders", () => {
  it("reminds confirmed attendees once for events within 24 hours", async () => {
    const org = await createUser("ORGANIZER");
    const soon = await insertEvent(org.id, { startsAt: hoursFromNow(5), endsAt: hoursFromNow(7) });
    const later = await insertEvent(org.id, { startsAt: hoursFromNow(48), endsAt: hoursFromNow(50) });
    const a = await createUser();
    const b = await createUser();
    await register(a, soon.id).expect(201);
    await register(b, soon.id).expect(201);
    await register(a, later.id).expect(201);
    await api().delete(`/api/events/${soon.id}/register`).set(b.auth).expect(204);

    expect(await sendDueReminders()).toBe(1);
    expect(await prisma.notification.count({ where: { type: "EVENT_REMINDER" } })).toBe(1);
    expect(await prisma.notification.count({ where: { type: "EVENT_REMINDER", userId: a.id } })).toBe(1);
    // A second scan does not repeat it.
    expect(await sendDueReminders()).toBe(0);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: later.id } })).reminderSentAt).toBeNull();
  });

  it("never sends reminders for cancelled or draft events", async () => {
    const org = await createUser("ORGANIZER");
    await insertEvent(org.id, { status: "CANCELLED", startsAt: hoursFromNow(2), endsAt: hoursFromNow(3) });
    await insertEvent(org.id, { status: "DRAFT", startsAt: hoursFromNow(2), endsAt: hoursFromNow(3) });
    expect(await sendDueReminders()).toBe(0);
  });
});
