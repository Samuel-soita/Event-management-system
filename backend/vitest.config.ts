import { defineConfig } from "vitest/config";

// Tests run against real PostgreSQL and Redis (docker compose locally, service containers in CI).
// Override with TEST_DATABASE_URL / TEST_REDIS_URL when they live elsewhere.
const databaseUrl = process.env["TEST_DATABASE_URL"] ?? "postgresql://eventhub:eventhub@localhost:55432/eventhub_test";
const redisUrl = process.env["TEST_REDIS_URL"] ?? "redis://localhost:56379/1";

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./test/globalSetup.ts"],
    setupFiles: ["./test/setup.ts"],
    // One shared database: files run one after another, tests inside a file in order.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      REDIS_URL: redisUrl,
      JWT_ACCESS_SECRET: "test-access-secret-0123456789abcdefghijklmnop",
      JWT_REFRESH_SECRET: "test-refresh-secret-0123456789abcdefghijklmnop",
      CORS_ORIGINS: "http://allowed.test",
      APP_URL: "http://app.test",
      LOG_LEVEL: "silent",
    },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/generated/**", "src/server.ts", "src/worker.ts", "src/scripts/**", "src/types/**"],
    },
  },
});
