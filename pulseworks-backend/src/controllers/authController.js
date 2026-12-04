import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import env from "../config/env.js"
import { AUTH_COOKIE_NAME } from "../middleware/auth.js"
import User from "../models/User.js"
import { disconnectUserSockets } from "../sockets/io.js"

const MAX_FAILED_LOGIN_ATTEMPTS = 5
const LOCK_DURATION_MS = 15 * 60 * 1000
const DEFAULT_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000
const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password"

// Precomputed dummy hash ensures constant-time bcrypt work when an email does not exist.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("pulseworks-timing-shield", 10)

const TIME_UNIT_MS = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
}

const createHttpError = (statusCode, message) => {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

const parseExpiresInMs = (expiresIn) => {
  if (typeof expiresIn === "number" && Number.isFinite(expiresIn) && expiresIn > 0) {
    return expiresIn * 1000
  }
  if (typeof expiresIn === "string") {
    const trimmed = expiresIn.trim()
    if (/^\d+$/.test(trimmed)) {
      return Number(trimmed) * 1000
    }
    const match = trimmed.match(/^(\d+)\s*(ms|s|m|h|d|w)$/i)
    if (match) {
      const value = Number(match[1])
      const unit = match[2].toLowerCase()
      return value * TIME_UNIT_MS[unit]
    }
  }
  return DEFAULT_COOKIE_MAX_AGE_MS
}

const getBaseCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax",
  path: "/",
})

const setAuthCookie = (res, user) => {
  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  )

  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getBaseCookieOptions(),
    maxAge: parseExpiresInMs(env.jwt.expiresIn),
  })
}

/**
 * Registers a new member user, sets an HttpOnly JWT cookie, and returns public user data.
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body

    const existingUser = await User.exists({ email })
    if (existingUser) {
      return next(createHttpError(409, "Duplicate value for email"))
    }

    const user = await User.create({
      name,
      email,
      password,
      role: "member",
    })

    setAuthCookie(res, user)
    res.status(201).json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
}

/**
 * Authenticates a user with constant-time comparison and account lockout, setting an HttpOnly JWT cookie.
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body

    const user = await User.findOne({ email }).select(
      "+password +failedLoginAttempts +lockUntil"
    )

    if (!user) {
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH)
      return next(createHttpError(401, INVALID_CREDENTIALS_MESSAGE))
    }

    const now = new Date()
    if (user.lockUntil && user.lockUntil > now) {
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH)
      return next(createHttpError(401, INVALID_CREDENTIALS_MESSAGE))
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      const priorLockExpired = user.lockUntil && user.lockUntil <= now
      const attempts = priorLockExpired ? 1 : (user.failedLoginAttempts || 0) + 1

      user.failedLoginAttempts = attempts
      user.lockUntil =
        attempts >= MAX_FAILED_LOGIN_ATTEMPTS
          ? new Date(Date.now() + LOCK_DURATION_MS)
          : null

      await user.save({ validateBeforeSave: false })
      return next(createHttpError(401, INVALID_CREDENTIALS_MESSAGE))
    }

    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      user.failedLoginAttempts = 0
      user.lockUntil = null
      await user.save({ validateBeforeSave: false })
    }

    setAuthCookie(res, user)
    res.status(200).json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
}

/**
 * Clears the authentication cookie to log out the current user.
 */
export const logout = (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME]
  if (token) {
    try {
      const decoded = jwt.verify(token, env.jwt.secret)
      if (decoded?.id) {
        disconnectUserSockets(decoded.id)
      }
    } catch {
      // Ignore invalid or expired tokens during logout so cookie clearing always succeeds.
    }
  }

  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions())
  res.status(200).json({ success: true, message: "Logged out successfully" })
}

/**
 * Returns the currently authenticated user profile.
 */
export const getMe = (req, res) => {
  res.status(200).json({ success: true, data: req.user })
}
