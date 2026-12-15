import type { NextFunction, Request, Response } from "express";
import { RateLimiterRedis, RateLimiterRes } from "rate-limiter-flexible";
import { redis } from "../lib/redis.js";
import { config } from "../config.js";
import { tooManyRequests } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

interface LimiterOptions {
  name: string;
  points: number;
  durationSeconds: number;
  key: (req: Request) => string;
  message: string;
}

export function rateLimit(opts: LimiterOptions) {
  const limiter = new RateLimiterRedis({
    storeClient: redis,
    keyPrefix: `rl:${opts.name}`,
    points: opts.points,
    duration: opts.durationSeconds,
  });
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await limiter.consume(opts.key(req));
      res.setHeader("RateLimit-Limit", String(opts.points));
      res.setHeader("RateLimit-Remaining", String(result.remainingPoints));
      next();
    } catch (err) {
      if (err instanceof RateLimiterRes) {
        const retry = Math.max(1, Math.ceil(err.msBeforeNext / 1000));
        res.setHeader("Retry-After", String(retry));
        throw tooManyRequests(opts.message, retry);
      }
      // Redis outage: fail open rather than take the whole API down, but make it visible.
      logger.error({ err, limiter: opts.name }, "rate limiter unavailable");
      next();
    }
  };
}

const ip = (req: Request) => req.ip ?? "unknown";
const bodyEmail = (req: Request) => {
  const email: unknown = (req.body as Record<string, unknown> | undefined)?.["email"];
  return typeof email === "string" ? email.trim().toLowerCase() : "";
};

export const apiLimiter = rateLimit({
  name: "api",
  points: 600,
  durationSeconds: 60,
  key: ip,
  message: "Too many requests. Please slow down.",
});

export const loginLimiter = rateLimit({
  name: "login",
  points: 10 * config.AUTH_RATE_LIMIT_SCALE,
  durationSeconds: 15 * 60,
  key: (req) => `${ip(req)}:${bodyEmail(req)}`,
  message: "Too many sign-in attempts. Please wait a few minutes and try again.",
});

export const registerLimiter = rateLimit({
  name: "register",
  points: 20 * config.AUTH_RATE_LIMIT_SCALE,
  durationSeconds: 60 * 60,
  key: ip,
  message: "Too many accounts created from this network. Please try again later.",
});

export const passwordResetLimiter = rateLimit({
  name: "pwreset",
  points: 5 * config.AUTH_RATE_LIMIT_SCALE,
  durationSeconds: 60 * 60,
  key: (req) => `${ip(req)}:${bodyEmail(req)}`,
  message: "Too many password reset requests. Please try again later.",
});
