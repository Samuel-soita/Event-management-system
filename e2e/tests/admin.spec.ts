import { expect, test } from "@playwright/test";
import { ADMIN, apiLogin, createAccount, createEvent, uiLogin } from "./fixtures";

test("admin dashboard shows platform stats and links to management pages", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  await createEvent(request, org);
  await uiLogin(page, ADMIN.email, ADMIN.password);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Admin" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Admin dashboard" })).toBeVisible();
  await expect(page.getByText("Users", { exact: true })).toBeVisible();
  await expect(page.getByText("Most popular upcoming events")).toBeVisible();
  await page.getByRole("link", { name: "All events" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "All events" })).toBeVisible();
  await page.goBack();
  await page.getByRole("link", { name: "Manage users" }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
});

test("promote an attendee to organiser; they get access on their next page load", async ({ page, request, browser }) => {
  const user = await createAccount(request, "USER", `Promotee ${Date.now()}`);
  await uiLogin(page, ADMIN.email, ADMIN.password);
  await page.goto("/admin/users");
  await page.getByLabel("Search name or email").fill(user.email);
  await expect(page.getByRole("cell", { name: user.email })).toBeVisible();
  await page.getByRole("combobox", { name: `Role for ${user.name}` }).click();
  await page.getByRole("option", { name: "Organiser" }).click();
  await expect(page.getByText(`${user.name} updated.`)).toBeVisible();

  const ctx = await browser.newContext();
  const userPage = await ctx.newPage();
  await uiLogin(userPage, user.email, user.password);
  await userPage.goto("/organizer");
  await expect(userPage.getByRole("heading", { level: 1, name: "My events" })).toBeVisible();
  await userPage.goto("/notifications");
  await expect(userPage.getByText("Your account role changed")).toBeVisible();
  await ctx.close();
});

test("deactivating a user signs them out everywhere and blocks sign-in", async ({ page, request, browser }) => {
  const user = await createAccount(request, "USER", `Deactivatee ${Date.now()}`);
  const ctx = await browser.newContext();
  const userPage = await ctx.newPage();
  await uiLogin(userPage, user.email, user.password);

  await uiLogin(page, ADMIN.email, ADMIN.password);
  await page.goto("/admin/users");
  await page.getByLabel("Search name or email").fill(user.email);
  await page.getByRole("switch", { name: `${user.name} active` }).click();
  await expect(page.getByText(`${user.name} updated.`)).toBeVisible();

  await userPage.reload();
  await expect(userPage.getByRole("link", { name: "Sign in" })).toBeVisible();
  await ctx.close();
  const res = await request.post("/api/auth/login", { data: { email: user.email, password: user.password } });
  expect(res.status()).toBe(401);

  // Reactivate so the account is usable again.
  await page.getByRole("switch", { name: `${user.name} active` }).click();
  await expect(page.getByRole("switch", { name: `${user.name} active` })).toBeChecked();
  expect(await apiLogin(request, user.email, user.password)).toBeTruthy();
});

test("admins cannot change their own role", async ({ page }) => {
  await uiLogin(page, ADMIN.email, ADMIN.password);
  await page.goto("/admin/users");
  await page.getByLabel("Search name or email").fill(ADMIN.email);
  await expect(page.getByRole("combobox", { name: `Role for ${ADMIN.name}` })).toHaveAttribute("aria-disabled", "true");
});
