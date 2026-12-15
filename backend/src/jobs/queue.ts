import { Queue } from "bullmq";
import type { Redis } from "ioredis";
import { createQueueConnection } from "../lib/redis.js";
import { logger } from "../lib/logger.js";

export const QUEUE_NAME = "eventhub";

export interface EmailJob {
  kind: "email";
  /** The worker looks the address up at send time, so deleted accounts are skipped. */
  userId: string;
  subject: string;
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
}

export interface RawEmailJob {
  kind: "raw-email";
  to: string;
  subject: string;
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
}

export interface ReminderScanJob {
  kind: "reminder-scan";
}

export type JobData = EmailJob | RawEmailJob | ReminderScanJob;

let connection: Redis | undefined;
let queue: Queue<JobData> | undefined;

export function getQueue(): Queue<JobData> {
  if (!queue) {
    connection = createQueueConnection();
    queue = new Queue<JobData>(QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: "exponential", delay: 5_000 },
        removeOnComplete: { age: 24 * 3600, count: 1000 },
        removeOnFail: { age: 7 * 24 * 3600 },
      },
    });
  }
  return queue;
}

/**
 * Enqueue jobs without letting a queue outage fail the user's request:
 * the in-app notification is already stored, the email is best effort.
 */
export async function enqueue(jobs: JobData[]): Promise<void> {
  if (jobs.length === 0) return;
  try {
    await getQueue().addBulk(jobs.map((data) => ({ name: data.kind, data })));
  } catch (err) {
    logger.error({ err, count: jobs.length }, "failed to enqueue jobs");
  }
}

export async function closeQueue(): Promise<void> {
  await queue?.close();
  await connection?.quit().catch(() => undefined);
  queue = undefined;
  connection = undefined;
}
