import { execFileSync } from "node:child_process";

/** Applies every migration to the test database once per run, exactly as production does. */
export default function setup(): void {
  const url = process.env["TEST_DATABASE_URL"] ?? "postgresql://eventhub:eventhub@localhost:55432/eventhub_test";
  if (!/test/.test(url)) throw new Error(`Refusing to run tests against a database whose URL does not mention "test": ${url}`);
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
}
