import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { z } from "zod";
import { fieldErrors } from "./errors";

export const emailField = z.string().trim().min(1, "Email is required").pipe(z.email({ error: "Enter a valid email address" }));
export const passwordField = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Password must contain at least one letter and one number");
export const nameField = z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name must be at most 80 characters");

/**
 * Copies server-side field errors onto the form so they show next to the right input.
 * Returns true when at least one field error was applied.
 */
export function applyServerErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, known: readonly Path<T>[]): boolean {
  const fields = fieldErrors(error);
  let applied = false;
  for (const [key, message] of Object.entries(fields)) {
    if ((known as readonly string[]).includes(key)) {
      setError(key as Path<T>, { type: "server", message });
      applied = true;
    }
  }
  return applied;
}
