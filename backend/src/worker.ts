import { Worker } from "bullmq";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { createQueueConnection } from "./lib/redis.js";
import { closeQueue, getQueue, QUEUE_NAME, type JobData } from "./jobs/queue.js";
import { processJob } from "./jobs/processor.js";

const connection = createQueueConnection();

const worker = new Worker<JobData>(QUEUE_NAME, processJob, { connection, concurrency: 10 });

worker.on("completed", (job) => logger.debug({ jobId: job.id, kind: job.data.kind }, "job completed"));
worker.on("failed", (job, err) =>
  logger.error({ jobId: job?.id, kind: job?.data.kind, attempts: job?.attemptsMade, err }, "job failed"),
);
worker.on("error", (err) => logger.error({ err }, "worker error"));

// One scheduler entry, upserted on every start, so restarts never duplicate it.
await getQueue().upsertJobScheduler("event-reminders", { every: 5 * 60 * 1000 }, { name: "reminder-scan", data: { kind: "reminder-scan" } });
logger.info("EventHub worker started");

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "worker shutting down");
  await worker.close();
  await Promise.allSettled([closeQueue(), connection.quit(), prisma.$disconnect()]);
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
