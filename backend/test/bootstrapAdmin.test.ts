import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { verifyPassword } from "../src/lib/security.js";
import { ensureBootstrapAdmin } from "../src/modules/users/bootstrapAdmin.js";
import { PASSWORD, createUser } from "./helpers.js";

describe("bootstrap admin", () => {
  it("does nothing when not configured", async () => {
    expect(await ensureBootstrapAdmin({ email: "", name: "", password: "" })).toBe("skipped");
    expect(await prisma.user.count()).toBe(0);
  });

  it("creates the admin once, and never changes an existing account", async () => {
    const env = { email: "Boss@Example.com", name: "The Boss", password: "Sup3rSecret!" };
    expect(await ensureBootstrapAdmin(env)).toBe("created");
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: "boss@example.com" } });
    expect(admin.role).toBe("ADMIN");
    expect(await verifyPassword("Sup3rSecret!", admin.passwordHash)).toBe(true);

    expect(await ensureBootstrapAdmin({ ...env, password: "Different99" })).toBe("exists");
    const again = await prisma.user.findUniqueOrThrow({ where: { email: "boss@example.com" } });
    expect(again.passwordHash).toBe(admin.passwordHash);
    expect(await prisma.user.count()).toBe(1);
  });

  it("does not promote an existing user", async () => {
    const user = await createUser("USER", { email: "someone@example.com" });
    expect(await ensureBootstrapAdmin({ email: "someone@example.com", name: "Someone", password: PASSWORD })).toBe("exists");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).role).toBe("USER");
  });

  it("rejects weak or malformed settings", async () => {
    expect(await ensureBootstrapAdmin({ email: "not-an-email", name: "X Y", password: "short" })).toBe("invalid");
    expect(await prisma.user.count()).toBe(0);
  });
});
