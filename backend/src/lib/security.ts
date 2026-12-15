import { createHash, randomBytes, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import type { Role } from "../generated/prisma/client.js";

// Low cost in tests keeps the suite fast; production uses a strong work factor.
const BCRYPT_ROUNDS = config.isTest ? 4 : 12;

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

/** A real hash to compare against when the user does not exist, so timing does not reveal which emails are registered. */
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser-password", BCRYPT_ROUNDS);
export const burnPasswordCheck = (password: string) => bcrypt.compare(password, DUMMY_HASH);

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = (bytes = 48) => randomBytes(bytes).toString("base64url");

const TICKET_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I lookalikes
export function generateTicketCode(): string {
  const pick = (n: number) => Array.from({ length: n }, () => TICKET_ALPHABET[randomInt(TICKET_ALPHABET.length)]).join("");
  return `EH-${pick(4)}-${pick(4)}`;
}

const JWT_ISSUER = "eventhub-api";
const JWT_AUDIENCE = "eventhub-web";

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign({ role: payload.role }, config.JWT_ACCESS_SECRET, {
    subject: payload.sub,
    expiresIn: config.ACCESS_TOKEN_TTL_SECONDS,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    algorithm: "HS256",
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: ["HS256"],
    });
    if (typeof decoded === "string" || typeof decoded.sub !== "string") return null;
    return { sub: decoded.sub, role: decoded["role"] as Role };
  } catch {
    return null;
  }
}
