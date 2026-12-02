import jwt from "jsonwebtoken"
import env from "../config/env.js"
import User from "../models/User.js"

export const AUTH_COOKIE_NAME = "pw_token"

const createHttpError = (statusCode, message) => {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

/**
 * Verifies the HttpOnly JWT cookie and attaches the authenticated user to req.user.
 */
export const protect = async (req, _res, next) => {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME]
    if (!token) {
      return next(createHttpError(401, "Authentication required"))
    }

    const decoded = jwt.verify(token, env.jwt.secret)
    if (!decoded?.id) {
      return next(createHttpError(401, "Invalid authentication token"))
    }

    const user = await User.findById(decoded.id)
    if (!user) {
      return next(createHttpError(401, "Authentication required"))
    }

    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

/**
 * Restricts route access to users matching one of the allowed roles.
 */
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(createHttpError(401, "Authentication required"))
  }

  if (!roles.includes(req.user.role)) {
    return next(createHttpError(403, "You do not have permission to perform this action"))
  }

  next()
}
