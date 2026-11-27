import axios from "axios"
import { z } from "zod"
import { apiClient } from "@/lib/apiClient"
import {
  externalTodoSchema,
  mapTodoToTask,
} from "@/schemas/externalTodoSchema"

const externalTodoListSchema = z.array(externalTodoSchema)

/**
 * Fetches sample external todos and maps them into validated PulseWorks tasks.
 */
export async function fetchExternalTasks({ signal } = {}) {
  try {
    const response = await apiClient.get("/todos", {
      params: { _limit: 6 },
      signal,
    })

    const parsed = externalTodoListSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("External API returned an unexpected task format.")
    }

    return parsed.data.map(mapTodoToTask)
  } catch (error) {
    if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
      throw error
    }
    if (error?.code === "ECONNABORTED") {
      throw new Error("External API request timed out. Please try again.", {
        cause: error,
      })
    }
    if (error instanceof Error && error.message) {
      throw new Error(error.message, { cause: error })
    }
    throw new Error("Failed to load external tasks.", { cause: error })
  }
}
