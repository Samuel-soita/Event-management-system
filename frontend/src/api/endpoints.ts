import { download, request } from "./client";
import type {
  AdminStats,
  AttendeePage,
  Attendee,
  AuthResponse,
  EventInput,
  EventItem,
  EventStatus,
  NotificationPage,
  Page,
  Registration,
  Review,
  ReviewPage,
  Role,
  User,
} from "./types";

export const authApi = {
  register: (body: { name: string; email: string; password: string; accountType: "USER" | "ORGANIZER" }) =>
    request<AuthResponse>("/auth/register", { method: "POST", body }),
  login: (body: { email: string; password: string }) => request<AuthResponse>("/auth/login", { method: "POST", body }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  forgotPassword: (email: string) => request<{ message: string }>("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (token: string, password: string) =>
    request<void>("/auth/reset-password", { method: "POST", body: { token, password } }),
};

export const usersApi = {
  me: () => request<{ user: User }>("/users/me"),
  update: (body: { name?: string; email?: string }) => request<{ user: User }>("/users/me", { method: "PATCH", body }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ accessToken: string }>("/users/me/password", { method: "POST", body: { currentPassword, newPassword } }),
  deleteAccount: (password: string) => request<void>("/users/me", { method: "DELETE", body: { password } }),
};

export interface EventFilters {
  q?: string;
  category?: string;
  city?: string;
  from?: string;
  to?: string;
  when?: "upcoming" | "past" | "all";
  featured?: boolean;
  sort?: "date" | "newest";
  page?: number;
  pageSize?: number;
}

export const eventsApi = {
  list: (filters: EventFilters) => request<Page<EventItem>>("/events", { query: { ...filters } }),
  facets: () => request<{ cities: string[] }>("/events/facets"),
  get: (id: string) => request<{ event: EventItem }>(`/events/${id}`),
  mine: (query: { status?: EventStatus; q?: string; page?: number; pageSize?: number }) =>
    request<Page<EventItem>>("/events/mine", { query }),
  create: (body: EventInput & { publish: boolean }) => request<{ event: EventItem }>("/events", { method: "POST", body }),
  update: (id: string, body: Partial<EventInput>) => request<{ event: EventItem }>(`/events/${id}`, { method: "PATCH", body }),
  publish: (id: string) => request<{ event: EventItem }>(`/events/${id}/publish`, { method: "POST" }),
  cancel: (id: string, reason?: string) =>
    request<{ event: EventItem }>(`/events/${id}/cancel`, { method: "POST", body: reason ? { reason } : {} }),
  remove: (id: string) => request<void>(`/events/${id}`, { method: "DELETE" }),
  register: (id: string) => request<{ registration: Registration }>(`/events/${id}/register`, { method: "POST" }),
  unregister: (id: string) => request<void>(`/events/${id}/register`, { method: "DELETE" }),
  attendees: (id: string, query: { q?: string; status?: string; page?: number; pageSize?: number }) =>
    request<AttendeePage>(`/events/${id}/attendees`, { query }),
  exportAttendees: (id: string) => download(`/events/${id}/attendees.csv`, `attendees-${id}.csv`),
  checkIn: (id: string, ticketCode: string) =>
    request<{ attendee: Attendee }>(`/events/${id}/check-in`, { method: "POST", body: { ticketCode } }),
  undoCheckIn: (id: string, registrationId: string) =>
    request<void>(`/events/${id}/check-in/${registrationId}`, { method: "DELETE" }),
  calendarUrl: (id: string) => `/api/events/${id}/calendar.ics`,
  reviews: (id: string, page = 1) => request<ReviewPage>(`/events/${id}/reviews`, { query: { page, pageSize: 10 } }),
  saveReview: (id: string, body: { rating: number; comment: string }) =>
    request<{ review: Review }>(`/events/${id}/reviews/me`, { method: "PUT", body }),
  deleteReview: (id: string) => request<void>(`/events/${id}/reviews/me`, { method: "DELETE" }),
};

export const registrationsApi = {
  mine: (when: "upcoming" | "past", page = 1) =>
    request<Page<Registration>>("/registrations/mine", { query: { when, page, pageSize: 20 } }),
  get: (id: string) => request<{ registration: Registration }>(`/registrations/${id}`),
};

export const notificationsApi = {
  list: (query: { unreadOnly?: boolean; page?: number }) =>
    request<NotificationPage>("/notifications", { query: { ...query, pageSize: 20 } }),
  unreadCount: () => request<{ unreadCount: number }>("/notifications/unread-count"),
  markRead: (id: string) => request<unknown>(`/notifications/${id}/read`, { method: "POST" }),
  markAllRead: () => request<void>("/notifications/read-all", { method: "POST" }),
  remove: (id: string) => request<void>(`/notifications/${id}`, { method: "DELETE" }),
};

export const adminApi = {
  stats: () => request<AdminStats>("/admin/stats"),
  users: (query: { q?: string; role?: Role; page?: number }) => request<Page<User>>("/admin/users", { query: { ...query, pageSize: 20 } }),
  updateUser: (id: string, body: { role?: Role; isActive?: boolean }) =>
    request<{ user: User }>(`/admin/users/${id}`, { method: "PATCH", body }),
};
