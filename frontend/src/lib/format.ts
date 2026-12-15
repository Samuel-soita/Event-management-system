import dayjs from "dayjs";
import type { EventCategory, EventItem, RegistrationState, Role } from "../api/types";

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONFERENCE: "Conference",
  WORKSHOP: "Workshop",
  MEETUP: "Meetup",
  CONCERT: "Concert",
  SPORTS: "Sports",
  FESTIVAL: "Festival",
  NETWORKING: "Networking",
  EXHIBITION: "Exhibition",
  OTHER: "Other",
};
export const CATEGORIES = Object.keys(CATEGORY_LABELS) as EventCategory[];

export const ROLE_LABELS: Record<Role, string> = { USER: "Attendee", ORGANIZER: "Organiser", ADMIN: "Admin" };

export const REGISTRATION_STATE_LABELS: Record<RegistrationState, string> = {
  OPEN: "Registration open",
  FULL: "Sold out",
  DEADLINE_PASSED: "Registration closed",
  STARTED: "Happening now",
  ENDED: "Event ended",
  CANCELLED: "Cancelled",
  NOT_PUBLISHED: "Not published",
};

/** "Sat, 14 Mar 2026 · 18:00" in the viewer's own time zone. */
export const formatDateTime = (iso: string) => dayjs(iso).format("ddd, D MMM YYYY · HH:mm");
export const formatDate = (iso: string) => dayjs(iso).format("D MMM YYYY");
export const formatTime = (iso: string) => dayjs(iso).format("HH:mm");

export function formatEventWhen(e: Pick<EventItem, "startsAt" | "endsAt">): string {
  const start = dayjs(e.startsAt);
  const end = dayjs(e.endsAt);
  return start.isSame(end, "day")
    ? `${start.format("ddd, D MMM YYYY · HH:mm")}–${end.format("HH:mm")}`
    : `${start.format("D MMM YYYY, HH:mm")} – ${end.format("D MMM YYYY, HH:mm")}`;
}

export const formatPlace = (e: Pick<EventItem, "isOnline" | "venue" | "city" | "country">) =>
  e.isOnline ? "Online" : `${e.venue}, ${e.city}`;

export function timeAgo(iso: string): string {
  const seconds = Math.max(0, dayjs().diff(dayjs(iso), "second"));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return formatDate(iso);
}

/** ISO string → value for <input type="datetime-local"> in local time. */
export const toLocalInput = (iso: string | null | undefined) => (iso ? dayjs(iso).format("YYYY-MM-DDTHH:mm") : "");
/** <input type="datetime-local"> value (local time) → ISO string in UTC. */
export const fromLocalInput = (value: string) => (value ? dayjs(value).toISOString() : null);

export const pluralize = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
