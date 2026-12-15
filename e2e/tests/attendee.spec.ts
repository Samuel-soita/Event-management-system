import { expect, test } from "@playwright/test";
import { createAccount, createEvent, uiLogin, unique, waitForEmail } from "./fixtures";

test("find an event by search and filters, then open it", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  const city = unique("Kisumu").slice(0, 30);
  const event = await createEvent(request, org, { title: `Lakeside ${unique("jazz")}`, category: "CONCERT", city });

  await page.goto("/");
  await page.getByRole("textbox", { name: "Search events" }).fill(event.title);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/\/events\?q=/);
  await expect(page.getByTestId("event-card")).toHaveCount(1);

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/events$/);
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: "Concert" }).click();
  await page.getByLabel("City").click();
  await page.getByRole("option", { name: city }).click();
  await expect(page).toHaveURL(new RegExp(`category=CONCERT`));
  await expect(page.getByTestId("event-card")).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId("event-card")).toHaveCount(1);
  await page.getByTestId("event-card").click();
  await expect(page.getByRole("heading", { level: 1, name: event.title })).toBeVisible();
});

test("register for an event, get a ticket with QR code, find it in My tickets, then cancel", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  const event = await createEvent(request, org, { capacity: 2 });
  const user = await createAccount(request);

  // Signed-out visitors are asked to sign in first and come straight back.
  await page.goto(`/events/${event.id}`);
  await page.getByRole("link", { name: "Sign in to register" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`/events/${event.id}$`));

  await expect(page.getByRole("heading", { name: "2 of 2 places left" })).toBeVisible();
  await page.getByRole("button", { name: "Register — free" }).click();
  await expect(page).toHaveURL(/\/tickets\/[0-9a-f-]{36}$/);
  const code = (await page.getByTestId("ticket-code").textContent())!.trim();
  expect(code).toMatch(/^EH-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  await expect(page.getByRole("img", { name: `QR code for ticket ${code}` })).toBeVisible();

  // Confirmation email is sent by the background worker.
  const mail = await waitForEmail(request, user.email, "Your ticket for");
  expect(mail).toContain(code);

  // The bell picks up the confirmation straight away (registering refreshes the unread count).
  await expect(page.getByRole("button", { name: "Notifications, 1 unread" })).toBeVisible();

  await page.getByRole("link", { name: "All my tickets" }).click();
  await expect(page.getByRole("heading", { level: 2, name: event.title })).toBeVisible();
  await expect(page.getByText(code)).toBeVisible();

  await page.goto(`/events/${event.id}`);
  await expect(page.getByText("You're going")).toBeVisible();
  await expect(page.getByRole("heading", { name: "1 of 2 places left" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel my registration" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel registration" }).click();
  await expect(page.getByText("Your registration has been cancelled.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Register — free" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "2 of 2 places left" })).toBeVisible();

  await page.goto("/tickets");
  await expect(page.getByText("Registration cancelled")).toBeVisible();
});

test("a sold-out event cannot be joined", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  const event = await createEvent(request, org, { capacity: 1 });
  const first = await createAccount(request);
  const reg = await request.post(`/api/events/${event.id}/register`, { headers: { Authorization: `Bearer ${first.token}` } });
  expect(reg.status()).toBe(201);

  const second = await createAccount(request);
  await uiLogin(page, second.email, second.password);
  await page.goto(`/events/${event.id}`);
  await expect(page.getByRole("button", { name: "Sold out" })).toBeDisabled();
});

test("notifications page: open, mark all read and delete", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  const user = await createAccount(request);
  for (let i = 0; i < 2; i++) {
    const e = await createEvent(request, org);
    await request.post(`/api/events/${e.id}/register`, { headers: { Authorization: `Bearer ${user.token}` } });
  }
  await uiLogin(page, user.email, user.password);
  await page.goto("/notifications");
  await expect(page.getByRole("tab", { name: "Unread (2)" })).toBeVisible();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByRole("tab", { name: "Unread (0)" })).toBeVisible();
  await page.getByRole("tab", { name: /Unread/ }).click();
  await expect(page).toHaveURL(/filter=unread/);
  await expect(page.getByText("No unread notifications")).toBeVisible();
  await page.getByRole("tab", { name: "All" }).click();
  await page.getByRole("button", { name: /Delete notification/ }).first().click();
  await expect(page.getByRole("button", { name: /Delete notification/ })).toHaveCount(1);

  // Clicking a notification goes to its link.
  await page.getByRole("button", { name: /^You're going to/ }).click();
  await expect(page).toHaveURL(/\/tickets\/[0-9a-f-]{36}$/);
});

test("someone else's ticket is not viewable", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  const event = await createEvent(request, org);
  const owner = await createAccount(request);
  const reg = await request.post(`/api/events/${event.id}/register`, { headers: { Authorization: `Bearer ${owner.token}` } });
  const ticketId = ((await reg.json()) as { registration: { id: string } }).registration.id;

  const snoop = await createAccount(request);
  await uiLogin(page, snoop.email, snoop.password);
  await page.goto(`/tickets/${ticketId}`);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
