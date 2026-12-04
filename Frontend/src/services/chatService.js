import { z } from "zod"
import { backendClient, rethrowApiError } from "@/lib/apiClient"

export const chatMessageItemSchema = z.object({
  id: z.string().min(1),
  sender: z.string().min(1),
  senderName: z.string().min(1),
  senderRole: z.enum(["member", "admin"]),
  content: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
})

const paginationSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
})

const chatMessagesResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(chatMessageItemSchema),
  pagination: paginationSchema,
})

/**
 * Fetches paginated workspace chat message history from the backend API.
 */
export async function getChatMessages({ page = 1, limit = 30, signal } = {}) {
  try {
    const response = await backendClient.get("/api/chat/messages", {
      params: { page, limit },
      signal,
    })

    const parsed = chatMessagesResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected chat history format.")
    }

    return {
      items: parsed.data.data,
      pagination: parsed.data.pagination,
    }
  } catch (error) {
    rethrowApiError(error, "Failed to load chat messages.")
  }
}
