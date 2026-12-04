import cookieParser from "cookie-parser"
import cors from "cors"
import express from "express"
import helmet from "helmet"
import env from "./config/env.js"
import { errorHandler, notFound } from "./middleware/errorHandler.js"
import apiRateLimiter from "./middleware/rateLimiter.js"
import sanitizeRequest from "./middleware/sanitize.js"
import activityRoutes from "./routes/activityRoutes.js"
import aiRoutes from "./routes/aiRoutes.js"
import authRoutes from "./routes/authRoutes.js"
import chatRoutes from "./routes/chatRoutes.js"
import healthRoutes from "./routes/healthRoutes.js"
import taskRoutes from "./routes/taskRoutes.js"
import userRoutes from "./routes/userRoutes.js"

const app = express()

const STATE_CHANGING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"])

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || env.clientOrigins.includes(origin)) {
      return callback(null, true)
    }
    const corsError = new Error("Origin not allowed by CORS")
    corsError.name = "CorsError"
    corsError.statusCode = 403
    return callback(corsError)
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["Retry-After"],
}

/**
 * Verifies Origin/Referer on state-changing requests to defend cookie auth against CSRF.
 */
const verifyRequestOrigin = (req, _res, next) => {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next()
  }

  const origin = req.get("origin")
  if (origin !== undefined) {
    if (env.clientOrigins.includes(origin)) {
      return next()
    }
    const csrfError = new Error("Forbidden: untrusted request origin")
    csrfError.statusCode = 403
    return next(csrfError)
  }

  const referer = req.get("referer")
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin
      if (env.clientOrigins.includes(refererOrigin)) {
        return next()
      }
    } catch {
      // Malformed Referer URL falls through to 403 below.
    }
    const csrfError = new Error("Forbidden: untrusted request referer")
    csrfError.statusCode = 403
    return next(csrfError)
  }

  // Non-browser clients (e.g. curl) omit Origin and Referer headers.
  return next()
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "https://res.cloudinary.com"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
)
app.use(cors(corsOptions))
app.use(express.json({ limit: "10kb" }))
app.use(cookieParser())
app.use("/api", verifyRequestOrigin)
app.use("/api", apiRateLimiter)
app.use(sanitizeRequest)

app.use("/api/health", healthRoutes)
app.use("/api/auth", authRoutes)
app.use("/api/tasks", taskRoutes)
app.use("/api/users", userRoutes)
app.use("/api/ai", aiRoutes)
app.use("/api/activity", activityRoutes)
app.use("/api/chat", chatRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
