import { useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import type { Role } from "../api/types";
import { FullPageLoader } from "../components/FullPageLoader";
import { safeNext } from "../lib/safeNext";
import { ForbiddenPage } from "../pages/ForbiddenPage";
import { useAuth } from "./useAuth";

/** Only for signed-in users; others go to /login and come back afterwards. */
export function RequireAuth({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === "loading") return <FullPageLoader />;
  if (!user) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  if (roles && !roles.includes(user.role)) return <ForbiddenPage />;
  return <>{children}</>;
}

/**
 * For sign-in and sign-up pages. People who arrive already signed in are sent on;
 * people who sign in on the page are left for the page itself to redirect.
 */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  const [guestOnArrival, setGuestOnArrival] = useState<boolean | null>(status === "loading" ? null : status === "anonymous");
  if (guestOnArrival === null && status !== "loading") setGuestOnArrival(status === "anonymous");

  if (guestOnArrival === null) return <FullPageLoader />;
  if (!guestOnArrival && status === "authenticated") {
    return <Navigate to={safeNext(new URLSearchParams(location.search).get("next"))} replace />;
  }
  return <>{children}</>;
}
