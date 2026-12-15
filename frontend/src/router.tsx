import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { GuestOnly, RequireAuth } from "./auth/guards";
import { RouteErrorPage } from "./pages/RouteErrorPage";

// Each page is its own chunk, so the first load stays small.
const HomePage = lazy(() => import("./pages/HomePage"));
const EventsPage = lazy(() => import("./pages/EventsPage"));
const EventDetailPage = lazy(() => import("./pages/EventDetailPage"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage"));
const MyTicketsPage = lazy(() => import("./pages/tickets/MyTicketsPage"));
const TicketPage = lazy(() => import("./pages/tickets/TicketPage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const OrganizerDashboardPage = lazy(() => import("./pages/organizer/OrganizerDashboardPage"));
const EventEditorPage = lazy(() => import("./pages/organizer/EventEditorPage"));
const AttendeesPage = lazy(() => import("./pages/organizer/AttendeesPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

const organisers = ["ORGANIZER", "ADMIN"] as const;

export const routes = [
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "events", element: <EventsPage /> },
      { path: "events/:id", element: <EventDetailPage /> },
      { path: "login", element: <GuestOnly><LoginPage /></GuestOnly> },
      { path: "register", element: <GuestOnly><RegisterPage /></GuestOnly> },
      { path: "forgot-password", element: <GuestOnly><ForgotPasswordPage /></GuestOnly> },
      { path: "reset-password", element: <ResetPasswordPage /> },
      { path: "tickets", element: <RequireAuth><MyTicketsPage /></RequireAuth> },
      { path: "tickets/:id", element: <RequireAuth><TicketPage /></RequireAuth> },
      { path: "notifications", element: <RequireAuth><NotificationsPage /></RequireAuth> },
      { path: "account", element: <RequireAuth><AccountPage /></RequireAuth> },
      { path: "organizer", element: <RequireAuth roles={[...organisers]}><OrganizerDashboardPage /></RequireAuth> },
      { path: "organizer/events/new", element: <RequireAuth roles={[...organisers]}><EventEditorPage /></RequireAuth> },
      { path: "organizer/events/:id/edit", element: <RequireAuth roles={[...organisers]}><EventEditorPage /></RequireAuth> },
      { path: "organizer/events/:id/attendees", element: <RequireAuth roles={[...organisers]}><AttendeesPage /></RequireAuth> },
      { path: "admin", element: <RequireAuth roles={["ADMIN"]}><AdminDashboardPage /></RequireAuth> },
      { path: "admin/users", element: <RequireAuth roles={["ADMIN"]}><AdminUsersPage /></RequireAuth> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
