import type { NotificationType } from "../../generated/prisma/client.js";
import { prisma, type Tx } from "../../lib/prisma.js";
import { enqueue, type EmailJob } from "../../jobs/queue.js";
import { config } from "../../config.js";

export interface NotifyInput {
  userIds: string[];
  type: NotificationType;
  title: string;
  body: string;
  /** App-relative path, e.g. /events/123 */
  link?: string;
  email?: { subject: string; paragraphs: string[]; ctaLabel?: string };
}

/**
 * Stores in-app notifications (inside the caller's transaction when given)
 * and returns the email jobs to enqueue once that transaction has committed.
 */
export async function createNotifications(input: NotifyInput, tx: Tx = prisma): Promise<EmailJob[]> {
  const userIds = [...new Set(input.userIds)];
  if (userIds.length === 0) return [];
  await tx.notification.createMany({
    data: userIds.map((userId) => ({
      userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
    })),
  });
  if (!input.email) return [];
  const email = input.email;
  return userIds.map((userId) => ({
    kind: "email" as const,
    userId,
    subject: email.subject,
    heading: input.title,
    paragraphs: email.paragraphs,
    ...(input.link ? { cta: { label: email.ctaLabel ?? "Open in EventHub", url: `${config.APP_URL}${input.link}` } } : {}),
  }));
}

export async function notify(input: NotifyInput): Promise<void> {
  const jobs = await createNotifications(input);
  await enqueue(jobs);
}
