import { z } from "zod"
import { taskSchema } from "@/schemas/taskSchema"

const PRIORITY_BY_MOD = ["low", "medium", "high"]

export const externalTodoSchema = z.object({
  userId: z.number().int().positive(),
  id: z.number().int().positive(),
  title: z.string(),
  completed: z.boolean(),
})

function formatFutureDueDate(offsetDays) {
  const now = new Date()
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetDays
  )
  const year = String(target.getFullYear())
  const month = String(target.getMonth() + 1).padStart(2, "0")
  const day = String(target.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function clampTitle(rawTitle, id) {
  const trimmed = rawTitle.trim().slice(0, 80).trim()
  if (trimmed.length >= 3) {
    return trimmed
  }
  return `External task #${id}`
}

/**
 * Maps a validated external todo item into a PulseWorks task validated by taskSchema.
 */
export function mapTodoToTask(todo) {
  const validatedTodo = externalTodoSchema.parse(todo)

  const mappedFields = taskSchema.parse({
    title: clampTitle(validatedTodo.title, validatedTodo.id),
    description: `Imported external workspace item #${validatedTodo.id} assigned to user #${validatedTodo.userId}.`,
    priority: PRIORITY_BY_MOD[validatedTodo.id % 3],
    status: validatedTodo.completed ? "done" : "todo",
    dueDate: formatFutureDueDate((validatedTodo.id % 7) + 1),
  })

  return {
    id: `ext-${validatedTodo.id}`,
    ...mappedFields,
  }
}
