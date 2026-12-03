import { z } from "zod"
import { backendClient, rethrowApiError } from "@/lib/apiClient"
import { backendTaskSchema } from "@/services/tasksService"

const AI_REQUEST_TIMEOUT_MS = 20000

const summarizeTaskResponseSchema = z.object({
  success: z.literal(true),
  cached: z.boolean().optional().default(false),
  data: backendTaskSchema,
})

const summarizeWorkloadResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    summary: z.string(),
    taskCount: z.number().int().nonnegative(),
  }),
})

/**
 * Requests an AI summary for a single task by ID.
 */
export async function summarizeTask(taskId, { force = false, signal } = {}) {
  try {
    const response = await backendClient.post(
      `/api/ai/tasks/${taskId}/summarize`,
      { force: Boolean(force) },
      {
        timeout: AI_REQUEST_TIMEOUT_MS,
        signal,
      }
    )

    const parsed = summarizeTaskResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected AI summary format.")
    }

    return {
      task: parsed.data.data,
      cached: parsed.data.cached,
    }
  } catch (error) {
    rethrowApiError(error, "Failed to summarize task.")
  }
}

/**
 * Requests an AI summary across the user's current workspace tasks.
 */
export async function summarizeWorkload({ signal } = {}) {
  try {
    const response = await backendClient.post(
      "/api/ai/tasks/summarize-workload",
      {},
      {
        timeout: AI_REQUEST_TIMEOUT_MS,
        signal,
      }
    )

    const parsed = summarizeWorkloadResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected workload summary format.")
    }

    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to summarize task workload.")
  }
}
