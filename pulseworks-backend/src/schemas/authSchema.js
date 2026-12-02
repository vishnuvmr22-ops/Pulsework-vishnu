import { z } from "zod"

/**
 * Zod schema for user registration; strips unknown keys so clients cannot supply role.
 */
export const registerSchema = z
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

/**
 * Zod schema for user login credentials.
 */
export const loginSchema = z
  .object({
    email: z
      .string({ error: "Email is required" })
      .trim()
      .toLowerCase()
      .email({ error: "Please provide a valid email address" }),
    password: z
      .string({ error: "Password is required" })
      .min(1, { error: "Password is required" })
      .max(128, { error: "Password must be at most 128 characters" }),
  })
  .strip()
