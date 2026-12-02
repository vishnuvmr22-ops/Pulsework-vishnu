import { z } from "zod"
import { backendClient, rethrowApiError } from "@/lib/apiClient"
import { authUserSchema } from "@/schemas/authSchema"

const usersListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(authUserSchema),
})

const userItemResponseSchema = z.object({
  success: z.literal(true),
  data: authUserSchema,
})

/**
 * Lists all users (admin-only).
 */
export async function getUsers({ page = 1, limit = 50, signal } = {}) {
  try {
    const response = await backendClient.get("/api/users", {
      params: { page, limit },
      signal,
    })
    const parsed = usersListResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected users list format.")
    }
    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to load users.")
  }
}

/**
 * Updates a user's role (admin-only).
 */
export async function updateUserRole(userId, role) {
  try {
    const response = await backendClient.patch(`/api/users/${userId}/role`, {
      role,
    })
    const parsed = userItemResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected user update format.")
    }
    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to update user role.")
  }
}

/**
 * Deletes a user and their tasks (admin-only).
 */
export async function deleteUser(userId) {
  try {
    const response = await backendClient.delete(`/api/users/${userId}`)
    const parsed = userItemResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected user delete format.")
    }
    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to delete user.")
  }
}
