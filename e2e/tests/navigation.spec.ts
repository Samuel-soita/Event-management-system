import { expect, test } from "@playwright/test";
import { createAccount, createEvent, uiLogin } from "./fixtures";

test.describe("public routes", () => {
  test("every public page loads directly and after a refresh", async ({ page, request }) => {
    const org = await createAccount(request, "ORGANIZER");
    const event = await createEvent(request, org);

    const pages: [string, RegExp | string][] = [
      ["/", "Find your next great event"],
      ["/events", "Explore events"],
      [`/events/${event.id}`, event.title],
      ["/login", "Sign in"],
      ["/register", "Create your account"],
      ["/forgot-password", "Reset your password"],
      ["/reset-password", "Reset link missing"],
    ];
    for (const [path, heading] of pages) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
  });

  test("unknown routes show a 404 page with a way back", async ({ page }) => {
    for (const path of ["/does-not-exist", "/events/not-a-real-id/extra", "/organizer/whatever"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    }
    await page.goto("/events/00000000-0000-4000-8000-000000000000");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await page.getByRole("link", { name: "Go home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("back and forward navigation keeps the right page", async ({ page, request }) => {
    const org = await createAccount(request, "ORGANIZER");
    const event = await createEvent(request, org);
    await page.goto(`/events?q=${encodeURIComponent(event.title)}`);
    await page.getByRole("link", { name: new RegExp(event.title) }).click();
    await expect(page.getByRole("heading", { level: 1, name: event.title })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1, name: "Explore events" })).toBeVisible();
    await expect(page.getByLabel("Search")).toHaveValue(event.title);
    await page.goForward();
    await expect(page.getByRole("heading", { level: 1, name: event.title })).toBeVisible();
  });
});

test.describe("protected routes", () => {
  for (const path of ["/tickets", "/notifications", "/account", "/organizer", "/organizer/events/new", "/admin", "/admin/users"]) {
    test(`${path} sends signed-out visitors to sign in`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
      await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
    });
  }

  test("after signing in you land on the page you asked for, and it survives a refresh", async ({ page, request }) => {
    const user = await createAccount(request);
    await page.goto("/notifications?filter=unread");
    await expect(page).toHaveURL(/\/login\?next=/);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill(user.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/notifications\?filter=unread$/);
    await expect(page.getByRole("heading", { level: 1, name: "Notifications" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Notifications" })).toBeVisible();
  });

  test("attendees get a 403 page for organiser and admin areas", async ({ page, request }) => {
    const user = await createAccount(request);
    await uiLogin(page, user.email, user.password);
    for (const path of ["/organizer", "/organizer/events/new", "/admin", "/admin/users"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();
    }
  });

  test("organisers get 403 for admin pages and for other organisers' events", async ({ page, request }) => {
    const owner = await createAccount(request, "ORGANIZER");
    const event = await createEvent(request, owner);
    const other = await createAccount(request, "ORGANIZER");
    await uiLogin(page, other.email, other.password);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();
    await page.goto(`/organizer/events/${event.id}/edit`);
    await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();
    await page.goto(`/organizer/events/${event.id}/attendees`);
    await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();
  });

  test("signed-in visitors are moved off the sign-in page", async ({ page, request }) => {
    const user = await createAccount(request);
    await uiLogin(page, user.email, user.password);
    await page.goto("/login?next=/tickets");
    await expect(page).toHaveURL(/\/tickets$/);
    await page.goto("/register?next=https://evil.example");
    await expect(page).toHaveURL(/\/$/);
  });
});

test("header navigation reaches every section", async ({ page, request, isMobile }) => {
  const org = await createAccount(request, "ORGANIZER");
  await uiLogin(page, org.email, org.password);
  const go = async (name: string) => {
    if (isMobile) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name }).click();
    } else {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
    }
  };
  await go("Explore events");
  await expect(page.getByRole("heading", { level: 1, name: "Explore events" })).toBeVisible();
  await go("My tickets");
  await expect(page.getByRole("heading", { level: 1, name: "My tickets" })).toBeVisible();
  await go("Organiser");
  await expect(page.getByRole("heading", { level: 1, name: "My events" })).toBeVisible();
});
