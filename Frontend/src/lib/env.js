import { z } from "zod"

const DEFAULT_ENV = {
  VITE_APP_NAME: "PulseWorks AI",
  VITE_APP_ENV: "development",
  VITE_API_URL: "http://localhost:5000",
  VITE_EXTERNAL_API_URL: "https://jsonplaceholder.typicode.com",
}

const envSchema = z.object({
  VITE_APP_NAME: z.string().trim().min(1).catch(DEFAULT_ENV.VITE_APP_NAME),
  VITE_APP_ENV: z.string().trim().min(1).catch(DEFAULT_ENV.VITE_APP_ENV),
  VITE_API_URL: z.string().trim().url().catch(DEFAULT_ENV.VITE_API_URL),
  VITE_EXTERNAL_API_URL: z
    .string()
    .trim()
    .url()
    .catch(DEFAULT_ENV.VITE_EXTERNAL_API_URL),
})

const parsedEnv = envSchema.parse(import.meta.env)

/**
 * Validated runtime environment configuration loaded from Vite's import.meta.env.
 */
export const env = {
  appName: parsedEnv.VITE_APP_NAME,
  appEnv: parsedEnv.VITE_APP_ENV,
  apiUrl: parsedEnv.VITE_API_URL,
  externalApiUrl: parsedEnv.VITE_EXTERNAL_API_URL,
}
