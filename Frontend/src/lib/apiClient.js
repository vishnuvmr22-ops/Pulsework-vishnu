import axios from "axios"
import { env } from "@/lib/env"

/**
 * Shared Axios client configured for public external workspace API requests.
 */
export const apiClient = axios.create({
  baseURL: env.externalApiUrl,
  timeout: 8000,
})

/**
 * Shared Axios client configured for the PulseWorks backend API.
 */
export const backendClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 15000,
})
