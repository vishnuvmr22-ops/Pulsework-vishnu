import { z } from "zod"

/**
 * Zod schema for user registration matching backend validation rules.
 */
export const registerSchema = z.object({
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

/**
 * Zod schema for user login credentials matching backend validation rules.
 */
export const loginSchema = z.object({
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

/**
 * Zod schema for authenticated user objects returned by the backend API.
 */
export const authUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["member", "admin"]),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})
