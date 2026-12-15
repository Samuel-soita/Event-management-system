import { z } from "zod";
import { EventCategory } from "../../generated/prisma/enums.js";
import { HttpError } from "../../lib/errors.js";

const dateTime = (label: string) =>
  z.iso.datetime({ offset: true, error: `${label} must be a valid date and time` }).transform((s) => new Date(s));

const webUrl = (label: string, protocol: RegExp, hint: string) =>
  z
    .string()
    .trim()
    .max(2048, `${label} is too long`)
    .pipe(z.url({ protocol, error: `${label} must be a valid ${hint} URL` }));

const tagsSchema = z
  .array(z.string().trim().toLowerCase().min(1, "Tags cannot be empty").max(30, "Tags must be at most 30 characters"))
  .max(10, "Use at most 10 tags")
  .transform((tags) => [...new Set(tags)]);

export const eventFields = {
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120, "Title must be at most 120 characters"),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(5000, "Description must be at most 5000 characters"),
  category: z.enum(EventCategory, { error: "Choose a category" }),
  venue: z.string().trim().min(2, "Venue is required").max(160, "Venue must be at most 160 characters"),
  city: z.string().trim().min(2, "City is required").max(80, "City must be at most 80 characters"),
  country: z.string().trim().min(2, "Country is required").max(80, "Country must be at most 80 characters"),
  isOnline: z.boolean(),
  onlineUrl: webUrl("Online link", /^https?$/, "http(s)").nullable(),
  // Images must be https so they load on a secure page (and pass the web server's content policy).
  coverImageUrl: webUrl("Cover image URL", /^https$/, "https").nullable(),
  startsAt: dateTime("Start"),
  endsAt: dateTime("End"),
  registrationDeadline: dateTime("Registration deadline").nullable(),
  capacity: z.number().int("Capacity must be a whole number").min(1, "Capacity must be at least 1").max(1_000_000).nullable(),
  tags: tagsSchema,
};

export const createEventSchema = z.object({
  ...eventFields,
  isOnline: eventFields.isOnline.default(false),
  onlineUrl: eventFields.onlineUrl.optional().default(null),
  coverImageUrl: eventFields.coverImageUrl.optional().default(null),
  registrationDeadline: eventFields.registrationDeadline.optional().default(null),
  capacity: eventFields.capacity.optional().default(null),
  tags: eventFields.tags.optional().default([]),
  publish: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional(),
});

export const updateEventSchema = z
  .object({ ...eventFields, isFeatured: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Provide at least one field to update");

export interface EventTiming {
  startsAt: Date;
  endsAt: Date;
  registrationDeadline: Date | null;
  isOnline: boolean;
  onlineUrl: string | null;
}

/** Rules that span several fields; run on the merged result of an update too. */
export function assertEventConsistency(e: EventTiming, opts: { mustStartInFuture: boolean }): void {
  const fields: Record<string, string> = {};
  if (e.endsAt <= e.startsAt) fields["endsAt"] = "End must be after the start";
  if (e.registrationDeadline && e.registrationDeadline > e.startsAt) {
    fields["registrationDeadline"] = "Registration deadline must be on or before the start";
  }
  if (opts.mustStartInFuture && e.startsAt <= new Date()) fields["startsAt"] = "Start must be in the future";
  if (e.isOnline && !e.onlineUrl) fields["onlineUrl"] = "Online events need a link";
  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, "VALIDATION_ERROR", "Some fields are invalid", { fields });
  }
}

export const listEventsQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(EventCategory).optional(),
  city: z.string().trim().max(80).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  when: z.enum(["upcoming", "past", "all"]).default("upcoming"),
  featured: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  sort: z.enum(["date", "newest"]).default("date"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
