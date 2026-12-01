import path from "node:path"
import { fileURLToPath } from "node:url"
import dotenv from "dotenv"
import { z } from "zod"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, "../../.env") })

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().trim().min(1, { error: "MONGO_URI is required" }),
  CLIENT_ORIGIN: z.string().trim().min(1, { error: "CLIENT_ORIGIN is required" }),
  CLOUDINARY_CLOUD_NAME: z
    .string()
    .trim()
    .min(1, { error: "CLOUDINARY_CLOUD_NAME is required" }),
  CLOUDINARY_API_KEY: z
    .string()
    .trim()
    .min(1, { error: "CLOUDINARY_API_KEY is required" }),
  CLOUDINARY_API_SECRET: z
    .string()
    .trim()
    .min(1, { error: "CLOUDINARY_API_SECRET is required" }),
})

const parsedEnv = envSchema.safeParse(process.env)

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ")
  console.error(`Invalid environment configuration: ${issues}`)
  process.exit(1)
}

const clientOrigins = parsedEnv.data.CLIENT_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

if (clientOrigins.length === 0) {
  console.error("Invalid environment configuration: CLIENT_ORIGIN must contain at least one origin")
  process.exit(1)
}

/**
 * Validated runtime environment configuration for the backend API.
 */
export const env = {
  nodeEnv: parsedEnv.data.NODE_ENV,
  isProduction: parsedEnv.data.NODE_ENV === "production",
  port: parsedEnv.data.PORT,
  mongoUri: parsedEnv.data.MONGO_URI,
  clientOrigins,
  cloudinary: {
    cloudName: parsedEnv.data.CLOUDINARY_CLOUD_NAME,
    apiKey: parsedEnv.data.CLOUDINARY_API_KEY,
    apiSecret: parsedEnv.data.CLOUDINARY_API_SECRET,
  },
}

export default env
