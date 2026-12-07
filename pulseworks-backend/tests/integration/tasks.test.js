import { beforeEach, describe, expect, it, jest } from "@jest/globals"
import mongoose from "mongoose"
import request from "supertest"

let uploadCounter = 0
const mockUploadImageBuffer = jest.fn(async () => {
  uploadCounter += 1
  return {
    secure_url: `https://res.cloudinary.com/test-cloud/image/upload/v1/pulseworks/tasks/mock-${uploadCounter}.png`,
    public_id: `pulseworks/tasks/mock-${uploadCounter}`,
  }
})
const mockDeleteCloudinaryAsset = jest.fn(async () => ({ result: "ok" }))

jest.unstable_mockModule("../../src/config/cloudinary.js", () => ({
  default: {},
  uploadImageBuffer: mockUploadImageBuffer,
  deleteCloudinaryAsset: mockDeleteCloudinaryAsset,
}))

const { default: app } = await import("../../src/app.js")
const { default: Task } = await import("../../src/models/Task.js")
const { registerUser } = await import("../helpers/authHelper.js")
const { setupTestDB } = await import("../setup/db.js")

setupTestDB()

const VALID_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
)

const getFutureDate = (daysAhead = 7) => {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000)
  return date.toISOString().slice(0, 10)
}

const buildTaskPayload = (overrides = {}) => ({
  title: "Prepare sprint review",
  description: "Collect metrics and verify deployment readiness before demo.",
  priority: "medium",
  status: "todo",
  dueDate: getFutureDate(),
  ...overrides,
})

describe("Task routes (/api/tasks)", () => {
  beforeEach(() => {
    uploadCounter = 0
    mockUploadImageBuffer.mockClear()
    mockDeleteCloudinaryAsset.mockClear()
  })

  describe("Authentication & input errors", () => {
    it("returns 401 when accessing task routes without a cookie", async () => {
      const listRes = await request(app).get("/api/tasks")
      const createRes = await request(app)
        .post("/api/tasks")
        .send(buildTaskPayload())

      expect(listRes.status).toBe(401)
      expect(createRes.status).toBe(401)
    })

    it("returns 400 for task validation errors", async () => {
      const { cookie } = await registerUser(app)

      const res = await request(app)
        .post("/api/tasks")
        .set("Cookie", cookie)
        .send({
          title: "ab",
          description: "short",
          priority: "urgent",
          dueDate: "2000-01-01",
        })

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(Array.isArray(res.body.details)).toBe(true)
    })

    it("returns 400 for an invalid ObjectId parameter", async () => {
      const { cookie } = await registerUser(app)

      const res = await request(app)
        .get("/api/tasks/not-a-valid-object-id")
        .set("Cookie", cookie)

      expect(res.status).toBe(400)
      expect(res.body.message).toMatch(/invalid id/i)
    })

    it("returns 404 when a valid task ObjectId does not exist", async () => {
      const { cookie } = await registerUser(app)
      const missingId = new mongoose.Types.ObjectId().toString()

      const res = await request(app)
        .get(`/api/tasks/${missingId}`)
        .set("Cookie", cookie)

      expect(res.status).toBe(404)
    })
  })

  describe("CRUD, pagination, filters, and summary invalidation", () => {
    it("creates a task (201) owned by the authenticated user", async () => {
      const { user, cookie } = await registerUser(app)

      const res = await request(app)
        .post("/api/tasks")
        .set("Cookie", cookie)
        .send(buildTaskPayload({ title: "Create integration tests" }))

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      expect(res.body.data.title).toBe("Create integration tests")
      expect(res.body.data.owner).toBe(user.id)
    })

    it("lists tasks with pagination and priority/status filters", async () => {
      const { cookie } = await registerUser(app)

      const payloads = [
        buildTaskPayload({ title: "Task Alpha", priority: "high", status: "todo" }),
        buildTaskPayload({ title: "Task Beta", priority: "high", status: "in-progress" }),
        buildTaskPayload({ title: "Task Gamma", priority: "low", status: "done" }),
        buildTaskPayload({ title: "Task Delta", priority: "high", status: "in-progress" }),
      ]

      for (const payload of payloads) {
        const created = await request(app)
          .post("/api/tasks")
          .set("Cookie", cookie)
          .send(payload)
        expect(created.status).toBe(201)
      }

      const page1 = await request(app)
        .get("/api/tasks?page=1&limit=2")
        .set("Cookie", cookie)
      expect(page1.status).toBe(200)
      expect(page1.body.data).toHaveLength(2)
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 4,
        totalPages: 2,
      })

      const filtered = await request(app)
        .get("/api/tasks?priority=high&status=in-progress")
        .set("Cookie", cookie)
      expect(filtered.status).toBe(200)
      expect(filtered.body.data).toHaveLength(2)
      expect(
        filtered.body.data.every(
          (item) => item.priority === "high" && item.status === "in-progress"
        )
      ).toBe(true)
    })

    it("gets a single task by ID, patches it (clearing cached summary), and deletes it", async () => {
      const { cookie } = await registerUser(app)

      const createRes = await request(app)
        .post("/api/tasks")
        .set("Cookie", cookie)
        .send(buildTaskPayload({ title: "Task for lifecycle" }))
      const taskId = createRes.body.data.id

      await Task.findByIdAndUpdate(taskId, {
        summary: "Cached summary text.",
        summaryGeneratedAt: new Date(),
      })

      const getRes = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set("Cookie", cookie)
      expect(getRes.status).toBe(200)
      expect(getRes.body.data.summary).toBe("Cached summary text.")

      const patchRes = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set("Cookie", cookie)
        .send({ status: "done", title: "Updated task title" })
      expect(patchRes.status).toBe(200)
      expect(patchRes.body.data.status).toBe("done")
      expect(patchRes.body.data.title).toBe("Updated task title")
      expect(patchRes.body.data.summary).toBeNull()
      expect(patchRes.body.data.summaryGeneratedAt).toBeNull()

      const deleteRes = await request(app)
        .delete(`/api/tasks/${taskId}`)
        .set("Cookie", cookie)
      expect(deleteRes.status).toBe(200)

      const getAfterDelete = await request(app)
        .get(`/api/tasks/${taskId}`)
        .set("Cookie", cookie)
      expect(getAfterDelete.status).toBe(404)
    })
  })

  describe("Attachments (mocked Cloudinary)", () => {
    it("uploads a valid PNG (201, https URL), rejects fake .png (400), >5MB (413), and 6th attachment (400), and deletes attachment (200)", async () => {
      const { cookie } = await registerUser(app)
      const createRes = await request(app)
        .post("/api/tasks")
        .set("Cookie", cookie)
        .send(buildTaskPayload({ title: "Attachment test task" }))
      const taskId = createRes.body.data.id

      const validUpload = await request(app)
        .post(`/api/tasks/${taskId}/attachments`)
        .set("Cookie", cookie)
        .attach("file", VALID_PNG_BUFFER, {
          filename: "pixel.png",
          contentType: "image/png",
        })

      expect(validUpload.status).toBe(201)
      expect(validUpload.body.data.attachments).toHaveLength(1)
      const firstAttachment = validUpload.body.data.attachments[0]
      expect(firstAttachment.url).toMatch(/^https:\/\//)
      expect(mockUploadImageBuffer).toHaveBeenCalledTimes(1)

      const fakePngRes = await request(app)
        .post(`/api/tasks/${taskId}/attachments`)
        .set("Cookie", cookie)
        .attach("file", Buffer.from("plain text disguised as png", "utf8"), {
          filename: "renamed.png",
          contentType: "image/png",
        })
      expect(fakePngRes.status).toBe(400)

      const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1, 0)
      const oversizedRes = await request(app)
        .post(`/api/tasks/${taskId}/attachments`)
        .set("Cookie", cookie)
        .attach("file", oversizedBuffer, {
          filename: "too-big.png",
          contentType: "image/png",
        })
      expect(oversizedRes.status).toBe(413)

      for (let count = 2; count <= 5; count += 1) {
        const res = await request(app)
          .post(`/api/tasks/${taskId}/attachments`)
          .set("Cookie", cookie)
          .attach("file", VALID_PNG_BUFFER, {
            filename: `img-${count}.png`,
            contentType: "image/png",
          })
        expect(res.status).toBe(201)
      }

      const sixthRes = await request(app)
        .post(`/api/tasks/${taskId}/attachments`)
        .set("Cookie", cookie)
        .attach("file", VALID_PNG_BUFFER, {
          filename: "sixth.png",
          contentType: "image/png",
        })
      expect(sixthRes.status).toBe(400)
      expect(sixthRes.body.message).toMatch(/maximum of 5/i)
      expect(mockUploadImageBuffer).toHaveBeenCalledTimes(5)

      const deleteAttachmentRes = await request(app)
        .delete(`/api/tasks/${taskId}/attachments/${firstAttachment.id}`)
        .set("Cookie", cookie)
      expect(deleteAttachmentRes.status).toBe(200)
      expect(deleteAttachmentRes.body.data.attachments).toHaveLength(4)
      expect(mockDeleteCloudinaryAsset).toHaveBeenCalledWith(
        firstAttachment.publicId
      )
    })
  })
})
