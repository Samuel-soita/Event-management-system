import "dotenv/config";
import { z } from "zod";

const bool = z
  .enum(["true", "false", "1", "0", ""])
  .default("false")
  .transform((v) => v === "true" || v === "1");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  CORS_ORIGINS: z
    .string()
    .default("")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  APP_URL: z.url().default("http://localhost:5173"),
  /** Leave empty to run without email (messages are logged and skipped). */
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: bool,
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  MAIL_FROM: z.string().default("EventHub <no-reply@eventhub.local>"),
  COOKIE_SECURE: bool,
  TRUST_PROXY: bool,
  /** Multiplies the sign-in, sign-up and password-reset limits. Keep 1 in production; raise only for test stacks. */
  AUTH_RATE_LIMIT_SCALE: z.coerce.number().int().min(1).max(10_000).default(1),
  /** Run the background job worker inside the API process (for single-instance hosting such as free tiers). */
  RUN_WORKER_IN_API: bool,
  /** How often the worker looks for events that need a 24-hour reminder. */
  REMINDER_SCAN_MINUTES: z.coerce.number().int().min(1).max(60).default(5),
  /**
   * Optional first administrator, created on startup only if no account with this email exists.
   * For hosts without a shell; remove the values once the account exists.
   */
  BOOTSTRAP_ADMIN_EMAIL: z.string().default(""),
  BOOTSTRAP_ADMIN_NAME: z.string().default(""),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().default(""),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  // Fail fast: a misconfigured server must not start.
  console.error(`Invalid environment configuration:\n${issues}`);
  process.exit(1);
}

export const config = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production",
  isTest: parsed.data.NODE_ENV === "test",
  emailEnabled: parsed.data.SMTP_HOST.trim() !== "",
  APP_URL: parsed.data.APP_URL.replace(/\/+$/, ""),
};

export type Config = typeof config;
