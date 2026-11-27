import axios from "axios"
import { env } from "@/lib/env"

/**
 * Shared Axios client configured for public external workspace API requests.
 */
export const apiClient = axios.create({
  baseURL: env.externalApiUrl,
  timeout: 8000,
})
