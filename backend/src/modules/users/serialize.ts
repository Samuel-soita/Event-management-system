import type { User } from "../../generated/prisma/client.js";

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: User["role"];
  isActive: boolean;
  createdAt: string;
}

export function serializeUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  };
}
