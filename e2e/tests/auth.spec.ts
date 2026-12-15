import { expect, test } from "@playwright/test";
import { PASSWORD, createAccount, uiLogin, unique, waitForEmail } from "./fixtures";

test("sign up as an attendee, stay signed in across reloads, then sign out", async ({ page }) => {
  const email = `${unique("signup")}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Wanjiku Kamau");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByText("Welcome to EventHub, Wanjiku!")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.goto("/tickets");
  await expect(page).toHaveURL(/\/login/);
});

test("sign-up form validates before sending and shows server errors", async ({ page, request }) => {
  const existing = await createAccount(request);
  await page.goto("/register");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Name must be at least 2 characters")).toBeVisible();
  await expect(page.getByText("Email is required")).toBeVisible();
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();

  await page.getByLabel("Full name").fill("Dup User");
  await page.getByLabel("Email").fill(existing.email);
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Confirm password").fill("different");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Password must be at least 8 characters")).toBeVisible();
  await expect(page.getByText("Passwords do not match")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("An account with this email already exists")).toBeVisible();
});

test("sign-in rejects a wrong password", async ({ page, request }) => {
  const user = await createAccount(request);
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("WrongPass999");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email or password")).toBeVisible();
});

test("forgotten password: email link resets it and old password stops working", async ({ page, request }) => {
  const user = await createAccount(request);
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists for that email")).toBeVisible();

  const body = await waitForEmail(request, user.email, "Reset your EventHub password");
  const link = /https?:\/\/\S+\/reset-password\?token=\S+/.exec(body)?.[0];
  expect(link).toBeTruthy();
  const url = new URL(link!);
  await page.goto(`${url.pathname}${url.search}`);
  await page.getByLabel("New password", { exact: true }).fill("BrandNew456");
  await page.getByLabel("Confirm new password").fill("BrandNew456");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Your password has been changed")).toBeVisible();

  // The link is single-use.
  await page.goto(`${url.pathname}${url.search}`);
  await page.getByLabel("New password", { exact: true }).fill("Another789x");
  await page.getByLabel("Confirm new password").fill("Another789x");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("invalid or has expired")).toBeVisible();

  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email or password")).toBeVisible();
  await uiLogin(page, user.email, "BrandNew456");
});

test("account settings: update profile and change password", async ({ page, request }) => {
  const user = await createAccount(request);
  await uiLogin(page, user.email, user.password);
  await page.goto("/account");
  await page.getByLabel("Full name").fill("Renamed Person");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Renamed Person");

  await page.getByLabel("Current password").fill(user.password);
  await page.getByLabel("New password", { exact: true }).fill("Changed789x");
  await page.getByLabel("Confirm new password").fill("Changed789x");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();
  // Still signed in on this device after a reload.
  await page.reload();
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
});

test("delete account asks for the password and signs you out", async ({ page, request }) => {
  const user = await createAccount(request);
  await uiLogin(page, user.email, user.password);
  await page.goto("/account");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Password").fill("WrongPass999");
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByText("Password is incorrect")).toBeVisible();

  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("dialog").getByLabel("Password").fill(user.password);
  await page.getByRole("dialog").getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByText("Your account has been deleted.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  const login = await request.post("/api/auth/login", { data: { email: user.email, password: user.password } });
  expect(login.status()).toBe(401);
});
