import { z } from "zod"
import { backendClient, rethrowApiError } from "@/lib/apiClient"
import { authUserSchema, loginSchema, registerSchema } from "@/schemas/authSchema"

const authUserResponseSchema = z.object({
  success: z.literal(true),
  data: authUserSchema,
})

/**
 * Registers a new member account via HttpOnly cookie auth.
 */
export async function registerUser(input) {
  try {
    const payload = registerSchema.parse(input)
    const response = await backendClient.post("/api/auth/register", payload)
    const parsed = authUserResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected registration format.")
    }
    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Registration failed.")
  }
}

/**
 * Authenticates an existing user and receives an HttpOnly session cookie.
 */
export async function loginUser(input) {
  try {
    const payload = loginSchema.parse(input)
    const response = await backendClient.post("/api/auth/login", payload)
    const parsed = authUserResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected login format.")
    }
    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Login failed.")
  }
}

/**
 * Clears the HttpOnly session cookie on the backend.
 */
export async function logoutUser() {
  try {
    await backendClient.post("/api/auth/logout")
  } catch (error) {
    rethrowApiError(error, "Logout failed.")
  }
}

/**
 * Fetches the currently authenticated user profile using the HttpOnly session cookie.
 */
export async function getCurrentUser({ signal } = {}) {
  try {
    const response = await backendClient.get("/api/auth/me", { signal })
    const parsed = authUserResponseSchema.safeParse(response.data)
    if (!parsed.success) {
      throw new Error("Backend returned an unexpected user profile format.")
    }
    return parsed.data.data
  } catch (error) {
    rethrowApiError(error, "Failed to verify current session.")
  }
}
