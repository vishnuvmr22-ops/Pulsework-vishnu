import mongoose from "mongoose"

/**
 * Validates req.body against a Zod schema and replaces req.body with whitelisted parsed data.
 */
export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {})
  if (!result.success) {
    return next(result.error)
  }

  req.body = result.data
  next()
}

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
export const validateObjectId = (paramName = "id") => (req, _res, next) => {
  const value = req.params[paramName]
  if (!mongoose.isValidObjectId(value)) {
    const error = new Error(`Invalid ${paramName} format`)
    error.statusCode = 400
    return next(error)
  }

  next()
}
