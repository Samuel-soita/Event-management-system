import { afterAll, beforeEach } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { redis } from "../src/lib/redis.js";
import { closeQueue } from "../src/jobs/queue.js";

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "Notification", "Review", "Registration", "Event", "RefreshToken", "PasswordResetToken", "User" RESTART IDENTITY CASCADE',
  );
  // Redis db 1 is reserved for tests: clears rate-limit counters and queued jobs.
  await redis.flushdb();
});

afterAll(async () => {
  await closeQueue();
  await prisma.$disconnect();
  redis.disconnect();
});
