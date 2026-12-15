export type Role = "USER" | "ORGANIZER" | "ADMIN";
export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type EventCategory =
  | "CONFERENCE"
  | "WORKSHOP"
  | "MEETUP"
  | "CONCERT"
  | "SPORTS"
  | "FESTIVAL"
  | "NETWORKING"
  | "EXHIBITION"
  | "OTHER";
export type RegistrationStatus = "CONFIRMED" | "CANCELLED";
export type RegistrationState = "OPEN" | "FULL" | "DEADLINE_PASSED" | "STARTED" | "ENDED" | "CANCELLED" | "NOT_PUBLISHED";
export type NotificationType =
  | "REGISTRATION_CONFIRMED"
  | "REGISTRATION_CANCELLED"
  | "EVENT_UPDATED"
  | "EVENT_CANCELLED"
  | "EVENT_REMINDER"
  | "ROLE_CHANGED";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface MyRegistration {
  id: string;
  status: RegistrationStatus;
  ticketCode: string;
  checkedInAt: string | null;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  venue: string;
  city: string;
  country: string;
  isOnline: boolean;
  onlineUrl: string | null;
  coverImageUrl: string | null;
  startsAt: string;
  endsAt: string;
  registrationDeadline: string | null;
  capacity: number | null;
  registeredCount: number;
  spotsLeft: number | null;
  status: EventStatus;
  isFeatured: boolean;
  tags: string[];
  organizer: { id: string; name: string };
  registrationState: RegistrationState;
  publishedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  canManage?: boolean;
  myRegistration?: MyRegistration | null;
  rating?: { average: number | null; count: number };
}

export interface Registration {
  id: string;
  status: RegistrationStatus;
  ticketCode: string;
  checkedInAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  attendee: { id: string; name: string; email: string };
  event: EventItem;
}

export interface Attendee {
  id: string;
  status: RegistrationStatus;
  ticketCode: string;
  checkedInAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string };
}

export interface AttendeePage extends Page<Attendee> {
  summary: { confirmed: number; checkedIn: number; cancelled: number };
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string };
}

export interface ReviewPage extends Page<Review> {
  average: number | null;
  myReview: Review | null;
  canReview: boolean;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage extends Page<AppNotification> {
  unreadCount: number;
}

export interface AdminStats {
  users: { total: number; byRole: Record<Role, number>; newLast30Days: number };
  events: { byStatus: Record<EventStatus, number>; upcoming: number };
  registrations: { confirmed: number; checkedIn: number; newLast30Days: number };
  topUpcomingEvents: { id: string; title: string; startsAt: string; capacity: number | null; registeredCount: number }[];
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface EventInput {
  title: string;
  description: string;
  category: EventCategory;
  venue: string;
  city: string;
  country: string;
  isOnline: boolean;
  onlineUrl: string | null;
  coverImageUrl: string | null;
  startsAt: string;
  endsAt: string;
  registrationDeadline: string | null;
  capacity: number | null;
  tags: string[];
  isFeatured?: boolean;
}
