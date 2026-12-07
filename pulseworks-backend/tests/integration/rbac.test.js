import { beforeEach, describe, expect, it, jest } from "@jest/globals"
import request from "supertest"

let uploadCounter = 0
const mockUploadImageBuffer = jest.fn(async () => {
  uploadCounter += 1
  return {
    secure_url: `https://res.cloudinary.com/test-cloud/image/upload/v1/pulseworks/tasks/rbac-${uploadCounter}.png`,
    public_id: `pulseworks/tasks/rbac-${uploadCounter}`,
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
const { default: User } = await import("../../src/models/User.js")
const { createAdminUser, registerUser } = await import(
  "../helpers/authHelper.js"
)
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

const createTaskFor = async (cookie, overrides = {}) => {
  const res = await request(app)
    .post("/api/tasks")
    .set("Cookie", cookie)
    .send({
      title: "Scoped workspace task",
      description: "Task created to verify RBAC and ownership isolation.",
      priority: "medium",
      status: "todo",
      dueDate: getFutureDate(),
      ...overrides,
    })
  expect(res.status).toBe(201)
  return res.body.data
}

describe("RBAC and ownership (/api/tasks, /api/users)", () => {
  beforeEach(() => {
    uploadCounter = 0
    mockUploadImageBuffer.mockClear()
    mockDeleteCloudinaryAsset.mockClear()
  })

  it("returns 404 when a member tries to get, patch, or delete another member's task", async () => {
    const memberA = await registerUser(app, { email: "member.a@example.com" })
    const memberB = await registerUser(app, { email: "member.b@example.com" })
    const taskB = await createTaskFor(memberB.cookie, {
      title: "Member B private task",
    })

    const getRes = await request(app)
      .get(`/api/tasks/${taskB.id}`)
      .set("Cookie", memberA.cookie)
    const patchRes = await request(app)
      .patch(`/api/tasks/${taskB.id}`)
      .set("Cookie", memberA.cookie)
      .send({ title: "Hijacked title" })
    const deleteRes = await request(app)
      .delete(`/api/tasks/${taskB.id}`)
      .set("Cookie", memberA.cookie)

    expect(getRes.status).toBe(404)
    expect(patchRes.status).toBe(404)
    expect(deleteRes.status).toBe(404)

    const stillExists = await Task.findById(taskB.id)
    expect(stillExists).not.toBeNull()
    expect(stillExists.title).toBe("Member B private task")
  })

  it("returns 403 when a member calls /api/users endpoints", async () => {
    const member = await registerUser(app, { email: "member.users@example.com" })

    const listRes = await request(app)
      .get("/api/users")
      .set("Cookie", member.cookie)
    const roleRes = await request(app)
      .patch(`/api/users/${member.user.id}/role`)
      .set("Cookie", member.cookie)
      .send({ role: "admin" })
    const deleteRes = await request(app)
      .delete(`/api/users/${member.user.id}`)
      .set("Cookie", member.cookie)

    expect(listRes.status).toBe(403)
    expect(roleRes.status).toBe(403)
    expect(deleteRes.status).toBe(403)
  })

  it("allows an admin to list all tasks and users, update a role, and delete a user with task & Cloudinary cascade", async () => {
    const admin = await createAdminUser(app, { email: "admin.ops@example.com" })
    const member = await registerUser(app, { email: "target.member@example.com" })

    await createTaskFor(admin.cookie, { title: "Admin task" })
    const memberTask = await createTaskFor(member.cookie, {
      title: "Member task with attachment",
    })

    const uploadRes = await request(app)
      .post(`/api/tasks/${memberTask.id}/attachments`)
      .set("Cookie", member.cookie)
      .attach("file", VALID_PNG_BUFFER, {
        filename: "evidence.png",
        contentType: "image/png",
      })
    expect(uploadRes.status).toBe(201)
    const uploadedPublicId = uploadRes.body.data.attachments[0].publicId

    const allTasksRes = await request(app)
      .get("/api/tasks")
      .set("Cookie", admin.cookie)
    expect(allTasksRes.status).toBe(200)
    expect(allTasksRes.body.data).toHaveLength(2)

    const allUsersRes = await request(app)
      .get("/api/users")
      .set("Cookie", admin.cookie)
    expect(allUsersRes.status).toBe(200)
    expect(allUsersRes.body.data).toHaveLength(2)
    expect(allUsersRes.body.data.every((u) => u.password === undefined)).toBe(
      true
    )

    const roleRes = await request(app)
      .patch(`/api/users/${member.user.id}/role`)
      .set("Cookie", admin.cookie)
      .send({ role: "admin" })
    expect(roleRes.status).toBe(200)
    expect(roleRes.body.data.role).toBe("admin")

    const deleteUserRes = await request(app)
      .delete(`/api/users/${member.user.id}`)
      .set("Cookie", admin.cookie)
    expect(deleteUserRes.status).toBe(200)

    expect(await User.findById(member.user.id)).toBeNull()
    expect(await Task.find({ owner: member.user.id })).toHaveLength(0)
    expect(mockDeleteCloudinaryAsset).toHaveBeenCalledWith(uploadedPublicId)
  })

  it("prevents an admin from demoting or deleting themselves (400)", async () => {
    const admin = await createAdminUser(app, { email: "admin.self@example.com" })

    const selfDemote = await request(app)
      .patch(`/api/users/${admin.user.id}/role`)
      .set("Cookie", admin.cookie)
      .send({ role: "member" })
    const selfDelete = await request(app)
      .delete(`/api/users/${admin.user.id}`)
      .set("Cookie", admin.cookie)

    expect(selfDemote.status).toBe(400)
    expect(selfDelete.status).toBe(400)
    expect(await User.findById(admin.user.id)).not.toBeNull()
  })
})
