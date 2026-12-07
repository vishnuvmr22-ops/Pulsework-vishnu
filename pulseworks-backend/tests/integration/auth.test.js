import { describe, expect, it } from "@jest/globals"
import jwt from "jsonwebtoken"
import request from "supertest"
import app from "../../src/app.js"
import env from "../../src/config/env.js"
import { AUTH_COOKIE_NAME } from "../../src/middleware/auth.js"
import {
  extractAuthCookie,
  loginUser,
  registerUser,
} from "../helpers/authHelper.js"
import { setupTestDB } from "../setup/db.js"

setupTestDB()

describe("Auth routes (/api/auth)", () => {
  describe("POST /api/auth/register", () => {
    it("registers a new member with 201, sets pw_token cookie, and omits password", async () => {
      const { res, user, cookie } = await registerUser(app, {
        name: "Alice Member",
        email: "alice.register@example.com",
        password: "Password123!",
      })

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      expect(user.email).toBe("alice.register@example.com")
      expect(user.role).toBe("member")
      expect(user.password).toBeUndefined()
      expect(res.body.token).toBeUndefined()
      expect(cookie).toMatch(new RegExp(`^${AUTH_COOKIE_NAME}=`))
    })

    it("returns 409 when registering a duplicate email", async () => {
      await registerUser(app, { email: "dup.user@example.com" })

      const res = await request(app).post("/api/auth/register").send({
        name: "Another Name",
        email: "dup.user@example.com",
        password: "Password123!",
      })

      expect(res.status).toBe(409)
      expect(res.body.success).toBe(false)
    })

    it("returns 400 for invalid registration payload", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "A",
        email: "not-an-email",
        password: "short",
      })

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(Array.isArray(res.body.details)).toBe(true)
    })

    it("ignores role='admin' in request body and forces role='member'", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Sneaky User",
        email: "sneaky.admin@example.com",
        password: "Password123!",
        role: "admin",
      })

      expect(res.status).toBe(201)
      expect(res.body.data.role).toBe("member")
      expect(res.body.data.password).toBeUndefined()
    })
  })

  describe("POST /api/auth/login", () => {
    it("returns 200 with HttpOnly pw_token cookie and no token in JSON body", async () => {
      const { credentials } = await registerUser(app, {
        email: "login.ok@example.com",
      })

      const { res, user, cookie } = await loginUser(app, {
        email: credentials.email,
        password: credentials.password,
      })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(user.email).toBe(credentials.email)
      expect(user.password).toBeUndefined()
      expect(res.body.token).toBeUndefined()
      expect(res.body.data.token).toBeUndefined()

      const setCookies = res.headers["set-cookie"] || []
      const tokenCookieHeader = setCookies.find((c) =>
        c.startsWith(`${AUTH_COOKIE_NAME}=`)
      )
      expect(tokenCookieHeader).toBeDefined()
      expect(tokenCookieHeader).toMatch(/HttpOnly/i)
      expect(cookie).toMatch(new RegExp(`^${AUTH_COOKIE_NAME}=`))
    })

    it("returns 401 with identical generic message for wrong password and unknown email", async () => {
      const { credentials } = await registerUser(app, {
        email: "login.wrongpass@example.com",
      })

      const wrongPassRes = await request(app).post("/api/auth/login").send({
        email: credentials.email,
        password: "WrongPassword999!",
      })

      const unknownEmailRes = await request(app).post("/api/auth/login").send({
        email: "nobody.here@example.com",
        password: "WrongPassword999!",
      })

      expect(wrongPassRes.status).toBe(401)
      expect(unknownEmailRes.status).toBe(401)
      expect(wrongPassRes.body.message).toBe("Invalid email or password")
      expect(unknownEmailRes.body.message).toBe(wrongPassRes.body.message)
    })

    it("locks the account after 5 failed attempts so the 6th attempt fails even with the right password", async () => {
      const { credentials } = await registerUser(app, {
        email: "login.lockout@example.com",
      })

      for (let attempt = 1; attempt <= 5; attempt += 1) {
        const failRes = await request(app).post("/api/auth/login").send({
          email: credentials.email,
          password: "WrongPassword1!",
        })
        expect(failRes.status).toBe(401)
      }

      const sixthRes = await request(app).post("/api/auth/login").send({
        email: credentials.email,
        password: credentials.password,
      })

      expect(sixthRes.status).toBe(401)
      expect(sixthRes.body.message).toBe("Invalid email or password")
      expect(extractAuthCookie(sixthRes.headers["set-cookie"])).toBeNull()
    })
  })

  describe("GET /api/auth/me", () => {
    it("returns 401 without a cookie", async () => {
      const res = await request(app).get("/api/auth/me")
      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
    })

    it("returns 200 with a valid cookie", async () => {
      const { user, cookie } = await registerUser(app, {
        email: "me.valid@example.com",
      })

      const res = await request(app).get("/api/auth/me").set("Cookie", cookie)

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.id).toBe(user.id)
      expect(res.body.data.email).toBe(user.email)
      expect(res.body.data.password).toBeUndefined()
    })

    it("returns 401 with a tampered cookie", async () => {
      const { user } = await registerUser(app, {
        email: "me.tampered@example.com",
      })
      const badToken = jwt.sign(
        { id: user.id, role: "admin" },
        "wrong-signing-secret-used-to-tamper"
      )

      const res = await request(app)
        .get("/api/auth/me")
        .set("Cookie", `${AUTH_COOKIE_NAME}=${badToken}`)

      expect(res.status).toBe(401)
    })

    it("returns 401 with an expired token", async () => {
      const { user } = await registerUser(app, {
        email: "me.expired@example.com",
      })
      const expiredToken = jwt.sign(
        { id: user.id, role: "member" },
        env.jwt.secret,
        { expiresIn: -10 }
      )

      const res = await request(app)
        .get("/api/auth/me")
        .set("Cookie", `${AUTH_COOKIE_NAME}=${expiredToken}`)

      expect(res.status).toBe(401)
      expect(res.body.message).toMatch(/expired/i)
    })
  })

  describe("POST /api/auth/logout", () => {
    it("returns 200 and clears the pw_token cookie", async () => {
      const { cookie } = await registerUser(app, {
        email: "logout.user@example.com",
      })

      const res = await request(app)
        .post("/api/auth/logout")
        .set("Cookie", cookie)

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)

      const clearedHeader = (res.headers["set-cookie"] || []).find((c) =>
        c.startsWith(`${AUTH_COOKIE_NAME}=`)
      )
      expect(clearedHeader).toBeDefined()
      expect(clearedHeader).toMatch(new RegExp(`^${AUTH_COOKIE_NAME}=;`))

      const meAfterLogout = await request(app)
        .get("/api/auth/me")
        .set("Cookie", clearedHeader.split(";")[0])
      expect(meAfterLogout.status).toBe(401)
    })
  })
})
