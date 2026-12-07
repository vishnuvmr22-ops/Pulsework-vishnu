import { describe, expect, it, jest } from "@jest/globals"
import request from "supertest"

jest.unstable_mockModule("../../src/config/cloudinary.js", () => ({
  default: {},
  uploadImageBuffer: jest.fn(),
  deleteCloudinaryAsset: jest.fn(),
}))

const { default: app } = await import("../../src/app.js")
const { registerUser } = await import("../helpers/authHelper.js")
const { setupTestDB } = await import("../setup/db.js")

setupTestDB()

const getFutureDate = (daysAhead = 7) => {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000)
  return date.toISOString().slice(0, 10)
}

describe("Security controls", () => {
  it("strips NoSQL operator keys from request payloads so injection attempts fail validation", async () => {
    await registerUser(app, { email: "victim@example.com" })

    const injectionRes = await request(app)
      .post("/api/auth/login")
      .send({
        email: { $ne: "" },
        password: { $gt: "" },
      })

    expect(injectionRes.status).toBe(400)
    expect(injectionRes.body.success).toBe(false)
  })

  it("strips HTML tags from task inputs", async () => {
    const { cookie } = await registerUser(app)

    const res = await request(app)
      .post("/api/tasks")
      .set("Cookie", cookie)
      .send({
        title: "<script>alert(1)</script>Clean Task Title",
        description: "<img src=x onerror=alert(1)>Valid description text.",
        priority: "high",
        dueDate: getFutureDate(),
      })

    expect(res.status).toBe(201)
    expect(res.body.data.title).toBe("alert(1)Clean Task Title")
    expect(res.body.data.title).not.toContain("<script>")
    expect(res.body.data.description).toBe("Valid description text.")
  })

  it("rejects JSON payloads over 10 KB with 413", async () => {
    const { cookie } = await registerUser(app)

    const oversizedBody = {
      title: "Oversized payload",
      description: "a".repeat(12 * 1024),
      priority: "low",
      dueDate: getFutureDate(),
    }

    const res = await request(app)
      .post("/api/tasks")
      .set("Cookie", cookie)
      .send(oversizedBody)

    expect(res.status).toBe(413)
  })

  it("enforces CSRF origin checks (403 on evil origin) and sets CORS credentials headers on allowed origin", async () => {
    const { cookie } = await registerUser(app)

    const badOriginRes = await request(app)
      .post("/api/tasks")
      .set("Cookie", cookie)
      .set("Origin", "http://evil.example.com")
      .send({
        title: "Blocked CSRF task",
        description: "Should never pass origin verification.",
        priority: "medium",
        dueDate: getFutureDate(),
      })

    expect(badOriginRes.status).toBe(403)

    const goodOriginRes = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173")

    expect(goodOriginRes.status).toBe(200)
    expect(goodOriginRes.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    )
    expect(goodOriginRes.headers["access-control-allow-credentials"]).toBe("true")
  })

  it("includes Helmet security headers on responses", async () => {
    const res = await request(app).get("/api/health")

    expect(res.status).toBe(200)
    expect(res.headers["x-content-type-options"]).toBe("nosniff")
    expect(res.headers["content-security-policy"]).toContain(
      "https://res.cloudinary.com"
    )
  })

  it("returns 429 from the real rate limiter when x-test-rate-limit is true", async () => {
    for (let i = 1; i <= 10; i += 1) {
      const res = await request(app)
        .post("/api/auth/login")
        .set("x-test-rate-limit", "true")
        .send({
          email: "ratelimit@example.com",
          password: "WrongPassword1!",
        })
      expect(res.status).toBe(401)
    }

    const blockedRes = await request(app)
      .post("/api/auth/login")
      .set("x-test-rate-limit", "true")
      .send({
        email: "ratelimit@example.com",
        password: "WrongPassword1!",
      })

    expect(blockedRes.status).toBe(429)
    expect(blockedRes.body.success).toBe(false)
  })
})
