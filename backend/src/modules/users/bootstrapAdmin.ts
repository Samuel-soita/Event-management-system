import { z } from "zod";
import { config } from "../../config.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";
import { hashPassword } from "../../lib/security.js";
import { emailSchema, nameSchema, passwordSchema } from "../../lib/validation.js";

export type BootstrapResult = "skipped" | "created" | "exists" | "invalid";

/**
 * Creates the first administrator from BOOTSTRAP_ADMIN_* settings, for hosts without a shell.
 * Never changes an existing account (so a forgotten setting cannot reset anyone's password).
 */
export async function ensureBootstrapAdmin(
  env: { email: string; name: string; password: string } = {
    email: config.BOOTSTRAP_ADMIN_EMAIL,
    name: config.BOOTSTRAP_ADMIN_NAME,
    password: config.BOOTSTRAP_ADMIN_PASSWORD,
  },
): Promise<BootstrapResult> {
  if (!env.email && !env.password) return "skipped";
  const parsed = z.object({ email: emailSchema, name: nameSchema, password: passwordSchema }).safeParse(env);
  if (!parsed.success) {
    logger.error({ fields: parsed.error.issues.map((i) => i.path.join(".")) }, "BOOTSTRAP_ADMIN_* settings are invalid; no admin created");
    return "invalid";
  }
  const { email, name, password } = parsed.data;
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    logger.info("bootstrap admin already exists; you can remove the BOOTSTRAP_ADMIN_* settings");
    return "exists";
  }
  await prisma.user.create({ data: { email, name, passwordHash: await hashPassword(password), role: "ADMIN" } });
  logger.info({ email }, "bootstrap admin created; remove the BOOTSTRAP_ADMIN_* settings now");
  return "created";
}
