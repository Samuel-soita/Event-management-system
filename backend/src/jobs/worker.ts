import { Worker } from "bullmq";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";
import { createQueueConnection } from "../lib/redis.js";
import { getQueue, QUEUE_NAME, type JobData } from "./queue.js";
import { processJob } from "./processor.js";

/**
 * Starts the job worker and the recurring reminder scan.
 * Tuned to keep Redis traffic low while idle (hosted Redis plans often meter commands):
 * jobs still start immediately because adding a job wakes the blocking wait.
 */
export async function startWorker(): Promise<{ close: () => Promise<void> }> {
  const connection = createQueueConnection();
  const worker = new Worker<JobData>(QUEUE_NAME, processJob, {
    connection,
    concurrency: 10,
    drainDelay: 60,
    stalledInterval: 5 * 60 * 1000,
  });

  worker.on("completed", (job) => logger.debug({ jobId: job.id, kind: job.data.kind }, "job completed"));
  worker.on("failed", (job, err) =>
    logger.error({ jobId: job?.id, kind: job?.data.kind, attempts: job?.attemptsMade, err }, "job failed"),
  );
  worker.on("error", (err) => logger.error({ err }, "worker error"));

  // One scheduler entry, upserted on every start, so restarts never duplicate it.
  await getQueue().upsertJobScheduler(
    "event-reminders",
    { every: config.REMINDER_SCAN_MINUTES * 60 * 1000 },
    { name: "reminder-scan", data: { kind: "reminder-scan" } },
  );
  logger.info({ reminderScanMinutes: config.REMINDER_SCAN_MINUTES }, "EventHub worker started");

  return {
    close: async () => {
      await worker.close();
      await connection.quit().catch(() => undefined);
    },
  };
}
