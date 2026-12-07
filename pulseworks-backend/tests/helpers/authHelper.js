import request from "supertest"
import { AUTH_COOKIE_NAME } from "../../src/middleware/auth.js"
import User from "../../src/models/User.js"

let userCounter = 0

/**
 * Extracts the pw_token cookie string from a Supertest response's Set-Cookie header.
 */
export const extractAuthCookie = (setCookieHeaders) => {
  if (!Array.isArray(setCookieHeaders)) {
    return null
  }

  const raw = setCookieHeaders.find((item) =>
    item.startsWith(`${AUTH_COOKIE_NAME}=`)
  )
  return raw ? raw.split(";")[0] : null
}

/**
 * Registers a fresh member account through /api/auth/register and returns its user, cookie, and credentials.
 */
export const registerUser = async (app, overrides = {}) => {
  userCounter += 1
  const credentials = {
    name: overrides.name || `Test User ${userCounter}`,
    email: overrides.email || `testuser.${userCounter}@example.com`,
    password: overrides.password || "Password123!",
  }

  const res = await request(app).post("/api/auth/register").send(credentials)
  const cookie = extractAuthCookie(res.headers["set-cookie"])

  return {
    res,
    user: res.body?.data || null,
    cookie,
    credentials,
  }
}

/**
 * Logs in an existing user through /api/auth/login and returns the response and cookie.
 */
export const loginUser = async (app, credentials) => {
  const res = await request(app).post("/api/auth/login").send(credentials)
  const cookie = extractAuthCookie(res.headers["set-cookie"])

  return {
    res,
    user: res.body?.data || null,
    cookie,
  }
}

/**
 * Registers a user, promotes them to admin in the test database, and returns a fresh admin session cookie.
 */
export const createAdminUser = async (app, overrides = {}) => {
  const { user, credentials } = await registerUser(app, overrides)
  if (!user?.id) {
    throw new Error("Failed to register user for admin promotion")
  }

  const promotedUser = await User.findByIdAndUpdate(
    user.id,
    { role: "admin" },
    { returnDocument: "after" }
  )

  const loginResult = await loginUser(app, {
    email: credentials.email,
    password: credentials.password,
  })

  return {
    user: promotedUser ? promotedUser.toJSON() : loginResult.user,
    cookie: loginResult.cookie,
    credentials,
  }
}
