import type { Role } from "../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by `authenticate` when a valid access token for an active user is present. */
      user?: { id: string; role: Role; email: string; name: string };
    }
  }
}

export {};
