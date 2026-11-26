/**
 * Runtime environment configuration loaded from Vite's import.meta.env.
 */
export const env = {
  appName: import.meta.env.VITE_APP_NAME || "PulseWorks AI",
  appEnv: import.meta.env.VITE_APP_ENV || "development",
  apiUrl: import.meta.env.VITE_API_URL || "http://localhost:5000",
}
