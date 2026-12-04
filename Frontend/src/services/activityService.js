import { z } from "zod"
import { backendClient, rethrowApiError } from "@/lib/apiClient"

export const activityItemSchema = z.object({
  id: z.string().min(1),
  actor: z.string().nullable().optional(),
  actorName: z.string(),
  targetUser: z.string().nullable().optional(),
  type: z.enum([
    "task_created",
    "task_updated",
    "task_status_changed",
    "task_deleted",
    "attachment_added",
    "attachment_removed",
    "summary_generated",
    "role_updated",
  ]),
  entityId: z.string().nullable().optional(),
  title: z.string(),
  summary: z.string(),
  createdAt: z.string(),
})

const paginationSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
})

const activityListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(activityItemSchema),
  pagination: paginationSchema,
})

/**
 * Fetches paginated activity feed items scoped to the current user's role.
 */
export async function getActivityFeed({ page = 1, limit = 20, signal } = {}) {
  try {
    const response = await backendClient.get("/api/activity", {
      params: { page, limit },
      signal,
    })

    const parsed = activityListResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected activity feed format.")
    }

    return {
      items: parsed.data.data,
      pagination: parsed.data.pagination,
    }
  } catch (error) {
    rethrowApiError(error, "Failed to load activity feed.")
  }
}
