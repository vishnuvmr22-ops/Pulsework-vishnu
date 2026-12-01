import axios from "axios"
import { z } from "zod"
import { backendClient } from "@/lib/apiClient"
import { taskSchema } from "@/schemas/taskSchema"

const attachmentSchema = z.object({
  id: z.string().min(1),
  url: z.string().url().refine((value) => value.startsWith("https://"), {
    message: "Attachment URL must use HTTPS",
  }),
  publicId: z.string().min(1),
  originalName: z.string().min(1),
  size: z.number().nonnegative(),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  uploadedAt: z.string().optional(),
})

export const backendTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["todo", "in-progress", "done"]),
  dueDate: z.string(),
  attachments: z.array(attachmentSchema).default([]),
  owner: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

const taskListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(backendTaskSchema),
})

const taskItemResponseSchema = z.object({
  success: z.literal(true),
  data: backendTaskSchema,
})

function rethrowApiError(error, fallbackMessage) {
  if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
    throw error
  }
  if (error?.code === "ECONNABORTED") {
    throw new Error("Backend request timed out. Please try again.", {
      cause: error,
    })
  }

  const serverDetails = error?.response?.data?.details
  const detailMessage = Array.isArray(serverDetails)
    ? serverDetails[0]?.message
    : undefined
  const serverMessage = error?.response?.data?.message

  const message =
    detailMessage ||
    serverMessage ||
    (error instanceof Error && error.message) ||
    fallbackMessage

  throw new Error(message, { cause: error })
}

/**
 * Fetches workspace tasks from the PulseWorks backend API.
 */
export async function getTasks({ signal } = {}) {
  try {
    const response = await backendClient.get("/api/tasks", {
      params: { limit: 50 },
      signal,
    })

    const parsed = taskListResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected task list format.")
    }

    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to load tasks from the server.")
  }
}

/**
 * Creates a new task on the PulseWorks backend API.
 */
export async function createTask(taskInput) {
  try {
    const payload = taskSchema.parse(taskInput)
    const response = await backendClient.post("/api/tasks", payload)

    const parsed = taskItemResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected task format.")
    }

    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to create task.")
  }
}

/**
 * Deletes a task by ID on the PulseWorks backend API.
 */
export async function deleteTask(taskId) {
  try {
    const response = await backendClient.delete(`/api/tasks/${taskId}`)

    const parsed = taskItemResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected delete response.")
    }

    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to delete task.")
  }
}

/**
 * Uploads an image attachment for a task using FormData field "file".
 */
export async function uploadAttachment(
  taskId,
  file,
  { onUploadProgress, signal } = {}
) {
  try {
    const formData = new FormData()
    formData.append("file", file)

    const response = await backendClient.post(
      `/api/tasks/${taskId}/attachments`,
      formData,
      {
        onUploadProgress,
        signal,
      }
    )

    const parsed = taskItemResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected attachment response.")
    }

    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to upload attachment.")
  }
}

/**
 * Deletes an attachment from a task on the PulseWorks backend API.
 */
export async function deleteAttachment(taskId, attachmentId) {
  try {
    const response = await backendClient.delete(
      `/api/tasks/${taskId}/attachments/${attachmentId}`
    )

    const parsed = taskItemResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected attachment delete response.")
    }

    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to delete attachment.")
  }
}
