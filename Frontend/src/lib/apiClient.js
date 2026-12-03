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

  const apiError = new Error(message, { cause: error })
  const status = error?.response?.status
  if (typeof status === "number") {
    apiError.status = status
  }

  const headerRetryAfter = error?.response?.headers?.["retry-after"]
  const bodyRetryAfter = error?.response?.data?.retryAfterSeconds
  const rawRetryAfter = headerRetryAfter ?? bodyRetryAfter
  if (rawRetryAfter !== undefined && rawRetryAfter !== null && rawRetryAfter !== "") {
    const numericRetry = Number(rawRetryAfter)
    if (Number.isFinite(numericRetry) && numericRetry > 0) {
      apiError.retryAfter = Math.ceil(numericRetry)
    } else if (typeof rawRetryAfter === "string") {
      const dateMs = Date.parse(rawRetryAfter)
      if (!Number.isNaN(dateMs)) {
        const diffSeconds = Math.ceil((dateMs - Date.now()) / 1000)
        if (diffSeconds > 0) {
          apiError.retryAfter = diffSeconds
        }
      }
    }
  }

  throw apiError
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
