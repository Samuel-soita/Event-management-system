import "dotenv/config";
import { defineConfig } from "prisma/config";

// The fallback URL lets `prisma generate` run during image builds, where no database is reachable.
// Commands that touch a database (migrate, db push) always run with DATABASE_URL set.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"] ?? "postgresql://build:build@127.0.0.1:1/build",
  },
});
