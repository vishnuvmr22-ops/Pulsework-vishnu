import multer from "multer"
import { ZodError } from "zod"
import env from "../config/env.js"

const AI_ERROR_MESSAGES = {
  429: "AI provider is busy. Please try again later.",
  502: "AI summarization service failed. Please try again later.",
  503: "AI service is unavailable. Please try again later.",
  504: "AI service timed out. Please try again.",
}

/**
 * Error representing an upstream or configuration failure in the AI service.
 */
export class AiServiceError extends Error {
  constructor(statusCode = 502, message) {
    const normalizedStatus = Object.hasOwn(AI_ERROR_MESSAGES, statusCode)
      ? statusCode
      : 502
    super(message || AI_ERROR_MESSAGES[normalizedStatus])
    this.name = "AiServiceError"
    this.statusCode = normalizedStatus
  }
}

/**
 * Handles unmatched routes by forwarding a 404 error to the global error handler.
 */
export const notFound = (req, _res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`)
  error.statusCode = 404
  next(error)
}

/**
 * Maps known validation, database, JSON, and CORS errors into a consistent JSON response.
 */
export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500
  let message = err.message || "Internal server error"
  let details

  if (err instanceof ZodError || err.name === "ZodError") {
    statusCode = 400
    message = "Validation failed"
    details = err.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }))
  } else if (err.name === "ValidationError") {
    statusCode = 400
    message = "Validation failed"
    details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }))
  } else if (err.name === "CastError") {
    statusCode = 400
    message = `Invalid ${err.path}: ${err.value}`
  } else if (err.code === 11000) {
    statusCode = 409
    const duplicateField =
      Object.keys(err.keyPattern || err.keyValue || {})[0] || "field"
    message = `Duplicate value for ${duplicateField}`
  } else if (
    err instanceof SyntaxError &&
    (err.type === "entity.parse.failed" || err.status === 400) &&
    "body" in err
  ) {
    statusCode = 400
    message = "Invalid JSON payload"
  } else if (err instanceof multer.MulterError || err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      statusCode = 413
      message = "File too large. Maximum allowed size is 5 MB."
    } else if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
      statusCode = 400
      message = "Only one image file is allowed in the 'file' field."
    } else {
      statusCode = 400
      message = err.message || "Invalid file upload"
    }
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401
    message = "Invalid authentication token"
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401
    message = "Authentication token has expired"
  } else if (err.name === "CloudinaryError") {
    statusCode = 502
    message = "Image storage service failed. Please try again later."
  } else if (err instanceof AiServiceError || err.name === "AiServiceError") {
    statusCode = Object.hasOwn(AI_ERROR_MESSAGES, err.statusCode)
      ? err.statusCode
      : 502
    message =
      statusCode === 503 && err.message === "AI service is not configured"
        ? "AI service is not configured"
        : AI_ERROR_MESSAGES[statusCode]
  } else if (err.name === "CorsError" || statusCode === 403) {
    statusCode = 403
    message = err.message || "Origin not allowed by CORS"
  } else if (statusCode >= 500 && env.isProduction) {
    message = "Internal server error"
  }

  if (statusCode >= 500) {
    console.error(`[Error ${statusCode}] ${err.message}`)
  }

  const payload = {
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(!env.isProduction && err.stack ? { stack: err.stack } : {}),
  }

  res.status(statusCode).json(payload)
}
