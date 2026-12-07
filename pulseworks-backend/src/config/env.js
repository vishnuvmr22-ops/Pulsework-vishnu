import path from "node:path"
import { fileURLToPath } from "node:url"
import dotenv from "dotenv"
import { z } from "zod"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
if (process.env.NODE_ENV !== "test") {
  dotenv.config({ path: path.resolve(__dirname, "../../.env") })
}

const emptyToUndefined = (val) =>
  typeof val === "string" && val.trim() === "" ? undefined : val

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
  JWT_SECRET: z
    .string({ error: "JWT_SECRET is required" })
    .trim()
    .min(32, { error: "JWT_SECRET must be at least 32 characters" }),
  JWT_EXPIRES_IN: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).default("1d")
  ),
  SEED_ADMIN_NAME: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(2).max(80).optional()
  ),
  SEED_ADMIN_EMAIL: z.preprocess(
    emptyToUndefined,
    z.string().trim().toLowerCase().email().optional()
  ),
  SEED_ADMIN_PASSWORD: z.preprocess(
    emptyToUndefined,
    z.string().min(8).max(128).optional()
  ),
  OPENAI_API_KEY: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).optional()
  ),
  AI_MODEL: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).optional()
  ),
  AI_TIMEOUT_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(120000).default(20000)
  ),
  SOCKET_RATE_LIMIT_PER_MIN: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(200).default(20)
  ),
  SOCKET_MAX_CONNECTIONS_PER_USER: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(50).default(5)
  ),
  ACTIVITY_TTL_DAYS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(365).default(30)
  ),
}).refine((data) => !data.OPENAI_API_KEY || Boolean(data.AI_MODEL), {
  path: ["AI_MODEL"],
  error: "AI_MODEL is required when OPENAI_API_KEY is set",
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
  jwt: {
    secret: parsedEnv.data.JWT_SECRET,
    expiresIn: parsedEnv.data.JWT_EXPIRES_IN,
  },
  seedAdmin: {
    name: parsedEnv.data.SEED_ADMIN_NAME,
    email: parsedEnv.data.SEED_ADMIN_EMAIL,
    password: parsedEnv.data.SEED_ADMIN_PASSWORD,
  },
  ai: {
    apiKey: parsedEnv.data.OPENAI_API_KEY,
    model: parsedEnv.data.AI_MODEL,
    timeoutMs: parsedEnv.data.AI_TIMEOUT_MS,
  },
  socket: {
    rateLimitPerMin: parsedEnv.data.SOCKET_RATE_LIMIT_PER_MIN,
    maxConnectionsPerUser: parsedEnv.data.SOCKET_MAX_CONNECTIONS_PER_USER,
  },
  activityTtlDays: parsedEnv.data.ACTIVITY_TTL_DAYS,
}

export default env
