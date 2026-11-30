import { z } from "zod"

/**
 * Zod schema for creating a user; role is intentionally omitted to prevent privilege escalation.
 */
export const createUserSchema = z
  .object({
    name: z
      .string({ error: "Name is required" })
      .trim()
      .min(2, { error: "Name must be at least 2 characters" })
      .max(80, { error: "Name must be at most 80 characters" }),
    email: z
      .string({ error: "Email is required" })
      .trim()
      .toLowerCase()
      .email({ error: "Please provide a valid email address" }),
    password: z
      .string({ error: "Password is required" })
      .min(8, { error: "Password must be at least 8 characters" })
      .max(128, { error: "Password must be at most 128 characters" }),
  })
  .strip()
