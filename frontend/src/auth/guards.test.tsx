import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router-dom";
import type { User } from "../api/types";
import { AuthContext, type AuthContextValue } from "./authContextValue";
import { GuestOnly, RequireAuth } from "./guards";

const user = (role: User["role"]): User => ({ id: "u1", email: "a@b.co", name: "Ann", role, isActive: true, createdAt: new Date().toISOString() });

function auth(status: AuthContextValue["status"], u: User | null = null): AuthContextValue {
  const noop = async () => undefined as never;
  return { status, user: u, login: noop, register: noop, logout: async () => undefined, setUser: () => undefined, setToken: () => undefined, clear: () => undefined };
}

function Where() {
  const loc = useLocation();
  return <div data-testid="where">{loc.pathname + loc.search}</div>;
}

function renderAt(path: string, value: AuthContextValue) {
  const router = createMemoryRouter(
    [
      { path: "/organizer", element: <RequireAuth roles={["ORGANIZER", "ADMIN"]}><p>organiser area</p></RequireAuth> },
      { path: "/tickets", element: <RequireAuth><p>tickets</p></RequireAuth> },
      { path: "/login", element: <GuestOnly><p>login form</p><Where /></GuestOnly> },
      { path: "*", element: <Where /> },
    ],
    { initialEntries: [path] },
  );
  return render(
    <AuthContext.Provider value={value}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
}

describe("route guards", () => {
  it("sends anonymous visitors to login with a return path", async () => {
    renderAt("/tickets?when=past", auth("anonymous"));
    expect(await screen.findByText("login form")).toBeInTheDocument();
    expect(screen.getByTestId("where")).toHaveTextContent("/login?next=%2Ftickets%3Fwhen%3Dpast");
  });

  it("shows a loader while the session is being restored", () => {
    renderAt("/tickets", auth("loading"));
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("lets the right roles in and shows 403 to others", async () => {
    const { unmount } = renderAt("/organizer", auth("authenticated", user("ORGANIZER")));
    expect(await screen.findByText("organiser area")).toBeInTheDocument();
    unmount();
    renderAt("/organizer", auth("authenticated", user("USER")));
    expect(await screen.findByText("You do not have access to this page")).toBeInTheDocument();
  });

  it("moves signed-in users off the login page to a safe destination", async () => {
    renderAt("/login?next=%2Ftickets", auth("authenticated", user("USER")));
    expect(await screen.findByText("tickets")).toBeInTheDocument();
  });

  it("never follows an external next URL", async () => {
    renderAt("/login?next=https%3A%2F%2Fevil.test", auth("authenticated", user("USER")));
    expect(await screen.findByTestId("where")).toHaveTextContent(/^\/$/);
  });
});
