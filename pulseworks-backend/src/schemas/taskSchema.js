import mongoose from "mongoose"
import { z } from "zod"

/**
 * Validates that a YYYY-MM-DD date string represents a valid calendar date today or later.
 */
export const isTodayOrFuture = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const [year, month, day] = value.split("-").map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return false
  }

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return parsed >= today
}

const dueDateSchema = z
  .string({ error: "Due date is required" })
  .trim()
  .min(1, { error: "Due date is required" })
  .refine(isTodayOrFuture, {
    error: "Due date must be today or in the future",
  })

const ownerSchema = z
  .string({ error: "Owner must be a valid ID" })
  .trim()
  .refine((val) => mongoose.isValidObjectId(val), {
    error: "Owner must be a valid ObjectId",
  })

const baseTaskFields = {
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(3, { error: "Title must be at least 3 characters" })
    .max(80, { error: "Title must be at most 80 characters" }),
  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(10, { error: "Description must be at least 10 characters" })
    .max(300, { error: "Description must be at most 300 characters" }),
  priority: z.enum(["low", "medium", "high"], {
    error: "Priority must be low, medium, or high",
  }),
  status: z.enum(["todo", "in-progress", "done"], {
    error: "Status must be todo, in-progress, or done",
  }),
  dueDate: dueDateSchema,
  owner: ownerSchema.optional(),
}

/**
 * Zod schema for creating a task, mirroring Frontend/src/schemas/taskSchema.js.
 */
export const createTaskSchema = z
  .object({
    ...baseTaskFields,
    status: baseTaskFields.status.default("todo"),
  })
  .strip()

/**
 * Zod schema for partial task updates; omits status default and checks dueDate only when sent.
 */
export const updateTaskSchema = z
  .object(baseTaskFields)
  .partial()
  .strip()
  .refine((data) => Object.keys(data).length > 0, {
    error: "At least one field must be provided for update",
  })

/**
 * Zod schema for sanitizing and validating task list query parameters.
 */
export const taskQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    priority: z.enum(["low", "medium", "high"]).optional(),
    status: z.enum(["todo", "in-progress", "done"]).optional(),
  })
  .strip()
