import { Redis } from "ioredis";
import { config } from "../config.js";

/** Shared connection for rate limiting and health checks. */
export const redis = new Redis(config.REDIS_URL, {
  enableOfflineQueue: true,
  maxRetriesPerRequest: 3,
  lazyConnect: false,
});

/** BullMQ needs connections that never give up on a request. */
export function createQueueConnection(): Redis {
  return new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
}
