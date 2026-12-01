import cors from "cors"
import express from "express"
import helmet from "helmet"
import env from "./config/env.js"
import { errorHandler, notFound } from "./middleware/errorHandler.js"
import apiRateLimiter from "./middleware/rateLimiter.js"
import sanitizeRequest from "./middleware/sanitize.js"
import healthRoutes from "./routes/healthRoutes.js"
import taskRoutes from "./routes/taskRoutes.js"
import userRoutes from "./routes/userRoutes.js"

const app = express()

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
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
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
app.use("/api", apiRateLimiter)
app.use(sanitizeRequest)

app.use("/api/health", healthRoutes)
app.use("/api/tasks", taskRoutes)
app.use("/api/users", userRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
