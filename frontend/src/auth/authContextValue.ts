import { createContext } from "react";
import type { User } from "../api/types";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; password: string; accountType: "USER" | "ORGANIZER" }) => Promise<User>;
  logout: () => Promise<void>;
  /** Replace the signed-in user's details after a profile change. */
  setUser: (user: User) => void;
  /** Store a new access token (after a password change). */
  setToken: (token: string) => void;
  /** Forget the session locally (after account deletion). */
  clear: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
