import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { redis } from "./lib/redis.js";
import { closeQueue } from "./jobs/queue.js";
import { startWorker } from "./jobs/worker.js";

const worker = await startWorker();

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "worker shutting down");
  await worker.close();
  await Promise.allSettled([closeQueue(), prisma.$disconnect(), redis.quit()]);
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
