import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { ADMIN } from "./tests/fixtures";

/**
 * The only privileged account is created exactly as an operator would: with the create-admin command.
 * Everything else in the tests is created through the public API or the UI.
 */
export default async function globalSetup(): Promise<void> {
  const base = process.env["E2E_BASE_URL"] ?? "http://localhost:8080";
  const health = await fetch(`${base}/api/health`).catch(() => null);
  if (!health?.ok) throw new Error(`The app is not reachable at ${base}. Start it with: docker compose up -d --build`);

  if (process.env["E2E_SKIP_ADMIN_SETUP"]) return;
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  execFileSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "-e",
      `ADMIN_EMAIL=${ADMIN.email}`,
      "-e",
      `ADMIN_NAME=${ADMIN.name}`,
      "-e",
      `ADMIN_PASSWORD=${ADMIN.password}`,
      "api",
      "node",
      "dist/scripts/create-admin.js",
    ],
    { cwd: root, stdio: "inherit" },
  );
}
