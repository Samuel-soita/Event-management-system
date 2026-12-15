import { createApp } from "./app.js";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { redis } from "./lib/redis.js";
import { closeQueue } from "./jobs/queue.js";
import { startWorker } from "./jobs/worker.js";
import { ensureBootstrapAdmin } from "./modules/users/bootstrapAdmin.js";

await ensureBootstrapAdmin().catch((err: unknown) => logger.error({ err }, "bootstrap admin failed"));
const worker = config.RUN_WORKER_IN_API ? await startWorker() : null;

const app = createApp();
const server = app.listen(config.PORT, () => {
  logger.info({ port: config.PORT, env: config.NODE_ENV, workerInApi: !!worker, email: config.emailEnabled }, "EventHub API listening");
});

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "shutting down");
  const force = setTimeout(() => process.exit(1), 10_000).unref();
  server.close(async () => {
    await worker?.close();
    await Promise.allSettled([prisma.$disconnect(), closeQueue(), redis.quit()]);
    clearTimeout(force);
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (err) => logger.error({ err }, "unhandled rejection"));
