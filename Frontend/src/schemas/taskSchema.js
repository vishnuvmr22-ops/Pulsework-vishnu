import { z } from "zod"

/**
 * Validates that a YYYY-MM-DD date string represents a valid calendar date today or later.
 */
function isTodayOrFuture(value) {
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

export const taskSchema = z.object({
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
  status: z
    .enum(["todo", "in-progress", "done"], {
      error: "Status must be todo, in-progress, or done",
    })
    .default("todo"),
  dueDate: z
    .string({ error: "Due date is required" })
    .min(1, { error: "Due date is required" })
    .refine(isTodayOrFuture, {
      error: "Due date must be today or in the future",
    }),
})
