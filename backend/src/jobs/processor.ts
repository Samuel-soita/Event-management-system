import type { Job } from "bullmq";
import { prisma } from "../lib/prisma.js";
import { renderEmail, sendMail } from "../lib/mailer.js";
import { logger } from "../lib/logger.js";
import { createNotifications } from "../modules/notifications/notify.js";
import { enqueue, type JobData } from "./queue.js";

const REMINDER_WINDOW_MS = 24 * 3600 * 1000;

export async function processJob(job: Pick<Job<JobData>, "data" | "id">): Promise<void> {
  const data = job.data;
  switch (data.kind) {
    case "email": {
      const user = await prisma.user.findUnique({ where: { id: data.userId }, select: { email: true, isActive: true } });
      if (!user?.isActive) return; // account gone or disabled: nothing to send
      const { text, html } = renderEmail({ heading: data.heading, paragraphs: data.paragraphs, ...(data.cta ? { cta: data.cta } : {}) });
      await sendMail({ to: user.email, subject: data.subject, text, html });
      return;
    }
    case "raw-email": {
      const { text, html } = renderEmail({ heading: data.heading, paragraphs: data.paragraphs, ...(data.cta ? { cta: data.cta } : {}) });
      await sendMail({ to: data.to, subject: data.subject, text, html });
      return;
    }
    case "reminder-scan": {
      await sendDueReminders();
      return;
    }
  }
}

/** Sends one reminder per event, to every confirmed attendee, once the event is within 24 hours. */
export async function sendDueReminders(now = new Date()): Promise<number> {
  const due = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      reminderSentAt: null,
      startsAt: { gt: now, lte: new Date(now.getTime() + REMINDER_WINDOW_MS) },
    },
    select: { id: true, title: true, startsAt: true, venue: true, city: true, isOnline: true },
  });

  let sent = 0;
  for (const event of due) {
    const jobs = await prisma.$transaction(async (tx) => {
      // Claim the event first so overlapping scans never send twice.
      const claimed = await tx.event.updateMany({ where: { id: event.id, reminderSentAt: null }, data: { reminderSentAt: now } });
      if (claimed.count === 0) return [];
      const attendees = await tx.registration.findMany({ where: { eventId: event.id, status: "CONFIRMED" }, select: { userId: true } });
      return createNotifications(
        {
          userIds: attendees.map((a) => a.userId),
          type: "EVENT_REMINDER",
          title: `Starting soon: ${event.title}`,
          body: `Starts ${event.startsAt.toUTCString()}${event.isOnline ? " (online)" : ` at ${event.venue}, ${event.city}`}.`,
          link: `/events/${event.id}`,
          email: {
            subject: `Reminder: ${event.title} starts soon`,
            paragraphs: [
              `“${event.title}” starts ${event.startsAt.toUTCString()}.`,
              event.isOnline ? "The joining link is on your ticket." : `Venue: ${event.venue}, ${event.city}.`,
              "Have your ticket code ready at the entrance.",
            ],
            ctaLabel: "View event",
          },
        },
        tx,
      );
    });
    await enqueue(jobs);
    sent += jobs.length;
  }
  if (due.length > 0) logger.info({ events: due.length, reminders: sent }, "event reminders queued");
  return sent;
}
