/**
 * Creates the first administrator, or promotes an existing account to admin.
 * There is no seed data: run this once after the first deploy.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='…' npm run create-admin
 */
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import { hashPassword } from "../lib/security.js";
import { emailSchema, nameSchema, passwordSchema } from "../lib/validation.js";

const input = z
  .object({ ADMIN_EMAIL: emailSchema, ADMIN_NAME: nameSchema, ADMIN_PASSWORD: passwordSchema })
  .safeParse(process.env);

if (!input.success) {
  console.error("Set ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD:");
  for (const issue of input.error.issues) console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  process.exit(1);
}

const { ADMIN_EMAIL: email, ADMIN_NAME: name, ADMIN_PASSWORD: password } = input.data;
const passwordHash = await hashPassword(password);
const existing = await prisma.user.findUnique({ where: { email } });
if (existing) {
  await prisma.user.update({ where: { email }, data: { role: "ADMIN", isActive: true, name, passwordHash } });
  console.log(`Promoted ${email} to admin and updated their password.`);
} else {
  await prisma.user.create({ data: { email, name, passwordHash, role: "ADMIN" } });
  console.log(`Created admin ${email}.`);
}
await prisma.$disconnect();
redis.disconnect();
