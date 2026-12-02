import axios from "axios"
import { env } from "@/lib/env"

let unauthorizedHandler = null

/**
 * Registers a callback invoked when the backend returns an unexpected 401 response.
 */
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler
}

/**
 * Normalizes Axios/backend validation errors into readable Error instances.
 */
export function rethrowApiError(error, fallbackMessage) {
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
 * Shared Axios client configured for public external workspace API requests.
 */
export const apiClient = axios.create({
  baseURL: env.externalApiUrl,
  timeout: 8000,
})

/**
 * Shared Axios client configured for the PulseWorks backend API with cookie credentials.
 */
export const backendClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 15000,
  withCredentials: true,
})

backendClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const requestUrl = error?.config?.url || ""
    const isIgnoredAuthEndpoint =
      requestUrl.includes("/api/auth/me") || requestUrl.includes("/api/auth/login")

    if (status === 401 && !isIgnoredAuthEndpoint) {
      if (unauthorizedHandler) {
        unauthorizedHandler()
      } else if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.assign("/login")
      }
    }

    return Promise.reject(error)
  }
)
