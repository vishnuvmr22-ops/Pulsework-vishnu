import rateLimit, { ipKeyGenerator } from "express-rate-limit"
import env from "../config/env.js"

const AI_WINDOW_MS = 15 * 60 * 1000
const AI_RATE_LIMIT = 10
const AI_DAILY_CAP = 30
const dailyAiUsage = new Map()

const shouldSkipRateLimit = (req) =>
  env.nodeEnv === "test" && req.get("x-test-rate-limit") !== "true"

const getUtcDateKey = () => new Date().toISOString().slice(0, 10)

const getSecondsUntilNextUtcDay = () => {
  const now = new Date()
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1
  )
  return Math.max(1, Math.ceil((nextMidnight - now.getTime()) / 1000))
}

const getUserOrIpKey = (req) =>
  req.user?._id ? req.user._id.toString() : ipKeyGenerator(req.ip || "")

/**
 * Basic API rate limiter allowing 100 requests per 15-minute window per IP.
 */
const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again after 15 minutes.",
  },
})

/**
 * Stricter rate limiter for file upload routes allowing 15 requests per 15-minute window per IP.
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    success: false,
    message: "Too many upload requests from this IP, please try again after 15 minutes.",
  },
})

/**
 * Stricter rate limiter for auth routes allowing 10 requests per 15-minute window per IP.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    success: false,
    message: "Too many authentication attempts from this IP, please try again after 15 minutes.",
  },
})

/**
 * Per-user rate limiter for AI routes allowing 10 requests per 15-minute window.
 */
export const aiRateLimiter = rateLimit({
  windowMs: AI_WINDOW_MS,
  limit: AI_RATE_LIMIT,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  keyGenerator: getUserOrIpKey,
  handler: (req, res, _next, options) => {
    const resetMs = req.rateLimit?.resetTime
      ? req.rateLimit.resetTime.getTime() - Date.now()
      : options.windowMs
    const retryAfterSeconds = Math.max(1, Math.ceil(resetMs / 1000))

    res.set("Retry-After", String(retryAfterSeconds))
    res.status(options.statusCode).json({
      success: false,
      message: "Too many AI summarization requests. Please try again later.",
      retryAfterSeconds,
    })
  },
})

/**
 * In-memory daily cap limiting each authenticated user to 30 AI requests per UTC day.
 */
export const aiDailyCap = (req, res, next) => {
  if (shouldSkipRateLimit(req)) {
    return next()
  }

  const userKey = getUserOrIpKey(req)
  const today = getUtcDateKey()
  const existing = dailyAiUsage.get(userKey)

  if (!existing || existing.date !== today) {
    dailyAiUsage.set(userKey, { date: today, count: 1 })
    return next()
  }

  if (existing.count >= AI_DAILY_CAP) {
    const retryAfterSeconds = getSecondsUntilNextUtcDay()
    res.set("Retry-After", String(retryAfterSeconds))
    return res.status(429).json({
      success: false,
      message: `Daily AI limit of ${AI_DAILY_CAP} requests reached. Please try again tomorrow.`,
      retryAfterSeconds,
    })
  }

  existing.count += 1
  return next()
}

export default apiRateLimiter
