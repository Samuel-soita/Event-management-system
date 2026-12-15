import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, createAccount, createEvent, uiLogin, unique, waitForEmail } from "./fixtures";

/** A datetime-local value N days from now at the given hour, in the browser's time zone. */
function localDateTime(daysAhead: number, hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function fillEventForm(page: Page, title: string) {
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Description").fill("Hands-on workshop covering TypeScript, testing and deployment for production web apps.");
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: "Workshop" }).click();
  await page.getByLabel("Tags").fill("typescript, testing");
  await page.getByLabel("Starts").fill(localDateTime(10, 9));
  await page.getByLabel("Ends").fill(localDateTime(10, 17));
  await page.getByLabel("Capacity").fill("25");
  await page.getByLabel("Venue").fill("Nairobi Garage");
  await page.getByRole("textbox", { name: "City", exact: true }).fill("Nairobi");
  await page.getByLabel("Country").fill("Kenya");
}

test("sign up as an organiser and land in the organiser workspace", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Host an event" }).click();
  await page.getByLabel("Full name").fill("Olivia Host");
  await page.getByLabel("Email").fill(`${unique("host")}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await expect(page.getByRole("radio", { name: "Organise events" })).toBeChecked();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/organizer$/);
  await expect(page.getByText("You have not created any events yet")).toBeVisible();
});

test("create a draft with validation, publish it, edit it and see it in the catalogue", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  await uiLogin(page, org.email, org.password);
  await page.goto("/organizer");
  await page.getByRole("link", { name: "New event" }).click();
  await expect(page).toHaveURL(/\/organizer\/events\/new$/);

  // Client-side validation
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page.getByText("Title must be at least 3 characters")).toBeVisible();
  await expect(page.getByText("Choose a category")).toBeVisible();

  const title = `Workshop ${unique("ts")}`;
  await fillEventForm(page, title);
  await page.getByLabel("Ends").fill(localDateTime(10, 8));
  await page.getByRole("button", { name: "Save as draft" }).click();
  await expect(page.getByText("End must be after the start")).toBeVisible();
  await page.getByLabel("Ends").fill(localDateTime(10, 17));
  await page.getByRole("button", { name: "Save as draft" }).click();

  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText("This is a draft.")).toBeVisible();
  const eventUrl = page.url();

  // Drafts are invisible to the public.
  const anon = await page.context().browser()!.newContext();
  const anonPage = await anon.newPage();
  await anonPage.goto(eventUrl);
  await expect(anonPage.getByRole("heading", { name: "Page not found" })).toBeVisible();

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Event published. People can now register.")).toBeVisible();
  await anonPage.reload();
  await expect(anonPage.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await anon.close();

  await page.getByRole("link", { name: "Edit details" }).click();
  await expect(page.getByLabel("Title")).toHaveValue(title);
  await page.getByLabel("Venue").fill("Kenyatta Conference Centre");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Kenyatta Conference Centre/ })).toBeVisible();

  await page.goto(`/events?q=${encodeURIComponent(title)}`);
  await expect(page.getByTestId("event-card")).toHaveCount(1);
  await page.goto("/organizer?status=PUBLISHED");
  await expect(page.getByRole("link", { name: title })).toBeVisible();
});

test("attendees list, check-in by code, CSV export, and cancelling notifies attendees", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  const event = await createEvent(request, org);
  const guest = await createAccount(request, "USER", "Grace Guest");
  const res = await request.post(`/api/events/${event.id}/register`, { headers: { Authorization: `Bearer ${guest.token}` } });
  const code = ((await res.json()) as { registration: { ticketCode: string } }).registration.ticketCode;

  await uiLogin(page, org.email, org.password);
  await page.goto(`/events/${event.id}`);
  await page.getByRole("link", { name: "Attendees & check-in" }).click();
  await expect(page).toHaveURL(new RegExp(`/organizer/events/${event.id}/attendees$`));
  await expect(page.getByRole("cell", { name: "Grace Guest" })).toBeVisible();

  await page.getByRole("textbox", { name: "Ticket code" }).fill("EH-ZZZZ-ZZZZ");
  await page.getByRole("button", { name: "Check in", exact: true }).first().click();
  await expect(page.getByText("No ticket with that code for this event")).toBeVisible();

  await page.getByRole("textbox", { name: "Ticket code" }).fill(code.toLowerCase());
  await page.getByRole("button", { name: "Check in", exact: true }).first().click();
  await expect(page.getByText(`Grace Guest checked in (${code}).`)).toBeVisible();
  await expect(page.getByText(/^Checked in \w/)).toBeVisible();

  await page.getByRole("textbox", { name: "Ticket code" }).fill(code);
  await page.getByRole("button", { name: "Check in", exact: true }).first().click();
  await expect(page.getByText(/already checked in/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
  expect(download.suggestedFilename()).toBe(`attendees-${event.id}.csv`);
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv).toContain('"Grace Guest"');
  expect(csv).toContain(code);

  await page.goto(`/events/${event.id}`);
  await page.getByRole("button", { name: "Cancel event" }).click();
  await page.getByRole("dialog").getByLabel(/Reason/).fill("Venue unavailable");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel event" }).click();
  await expect(page.getByText("This event has been cancelled")).toBeVisible();
  const mail = await waitForEmail(request, guest.email, "Event cancelled");
  expect(mail).toContain("Venue unavailable");
});

test("delete a draft event", async ({ page, request }) => {
  const org = await createAccount(request, "ORGANIZER");
  const event = await createEvent(request, org, { publish: false });
  await uiLogin(page, org.email, org.password);
  await page.goto(`/events/${event.id}`);
  await page.getByRole("button", { name: "Delete event" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete event" }).click();
  await expect(page).toHaveURL(/\/organizer$/);
  await expect(page.getByText("Event deleted.")).toBeVisible();
  await page.goto(`/events/${event.id}`);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
