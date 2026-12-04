import assert from "node:assert/strict"
import http from "node:http"
import { after, afterEach, before, describe, it } from "node:test"
import jwt from "jsonwebtoken"
import mongoose from "mongoose"
import { io as createClient } from "socket.io-client"

process.env.NODE_ENV ??= "test"
process.env.MONGO_URI ??= "mongodb://127.0.0.1:27017/pulseworks_test"
process.env.CLIENT_ORIGIN ??= "http://localhost:5173"
process.env.CLOUDINARY_CLOUD_NAME ??= "test-cloud"
process.env.CLOUDINARY_API_KEY ??= "test-cloudinary-key"
process.env.CLOUDINARY_API_SECRET ??= "test-cloudinary-secret"
process.env.JWT_SECRET ??= "test-jwt-secret-that-is-at-least-32-chars"
process.env.SOCKET_RATE_LIMIT_PER_MIN ??= "20"
process.env.SOCKET_MAX_CONNECTIONS_PER_USER ??= "5"

const { default: env } = await import("../src/config/env.js")
const { AUTH_COOKIE_NAME } = await import("../src/middleware/auth.js")
const { default: Activity } = await import("../src/models/Activity.js")
const { default: Message } = await import("../src/models/Message.js")
const { default: User } = await import("../src/models/User.js")
const { recordAndEmitActivity } = await import(
  "../src/services/activityService.js"
)
const { initSocket } = await import("../src/sockets/index.js")

const MEMBER_A = {
  _id: new mongoose.Types.ObjectId("650000000000000000000001"),
  name: "Member One",
  role: "member",
}
const MEMBER_B = {
  _id: new mongoose.Types.ObjectId("650000000000000000000002"),
  name: "Member Two",
  role: "member",
}
const ADMIN_USER = {
  _id: new mongoose.Types.ObjectId("650000000000000000000003"),
  name: "Workspace Admin",
  role: "admin",
}

const USERS_BY_ID = new Map([
  [MEMBER_A._id.toString(), MEMBER_A],
  [MEMBER_B._id.toString(), MEMBER_B],
  [ADMIN_USER._id.toString(), ADMIN_USER],
])

const signToken = (user, secret = env.jwt.secret) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, secret, {
    expiresIn: "1h",
  })

const connectClient = (baseUrl, cookie) =>
  new Promise((resolve, reject) => {
    const client = createClient(baseUrl, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: false,
      ...(cookie
        ? {
            extraHeaders: {
              Cookie: cookie,
            },
          }
        : {}),
    })

    const onConnect = () => {
      cleanup()
      resolve(client)
    }

    const onError = (err) => {
      cleanup()
      client.close()
      reject(err)
    }

    const cleanup = () => {
      client.off("connect", onConnect)
      client.off("connect_error", onError)
    }

    client.on("connect", onConnect)
    client.on("connect_error", onError)
    client.connect()
  })

const emitAck = (client, event, payload) =>
  new Promise((resolve) => {
    client.emit(event, payload, (response) => resolve(response))
  })

describe("Socket.io server", () => {
  let httpServer
  let ioServer
  let baseUrl
  const activeClients = []

  const originalUserFindById = User.findById
  const originalMessageCreate = Message.create
  const originalActivityCreate = Activity.create

  const trackClient = (client) => {
    activeClients.push(client)
    return client
  }

  before(async () => {
    User.findById = (id) => ({
      select: async () => USERS_BY_ID.get(String(id)) || null,
    })

    Message.create = async (doc) => {
      const serialized = {
        id: new mongoose.Types.ObjectId().toString(),
        sender: String(doc.sender),
        senderName: doc.senderName,
        senderRole: doc.senderRole,
        content: doc.content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      return {
        ...serialized,
        toJSON: () => serialized,
      }
    }

    Activity.create = async (doc) => ({
      id: new mongoose.Types.ObjectId().toString(),
      actor: doc.actor,
      actorName: doc.actorName,
      targetUser: doc.targetUser,
      type: doc.type,
      entityId: doc.entityId,
      title: doc.title,
      summary: doc.summary,
      createdAt: new Date(),
    })

    httpServer = http.createServer()
    ioServer = initSocket(httpServer)

    await new Promise((resolve) => {
      httpServer.listen(0, "127.0.0.1", () => {
        const address = httpServer.address()
        baseUrl = `http://127.0.0.1:${address.port}`
        resolve()
      })
    })
  })

  afterEach(() => {
    while (activeClients.length > 0) {
      const client = activeClients.pop()
      if (client && client.connected) {
        client.disconnect()
      } else {
        client?.close()
      }
    }
  })

  after(async () => {
    User.findById = originalUserFindById
    Message.create = originalMessageCreate
    Activity.create = originalActivityCreate

    await new Promise((resolve) => ioServer.close(() => resolve()))
    await new Promise((resolve) => httpServer.close(() => resolve()))
  })

  it("refuses a connection with no cookie", async () => {
    await assert.rejects(
      () => connectClient(baseUrl),
      (err) => /authentication required/i.test(err.message)
    )
  })

  it("refuses a connection with a tampered token", async () => {
    const badToken = signToken(MEMBER_A, "wrong-secret-that-will-fail-signature")
    await assert.rejects(
      () => connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${badToken}`),
      (err) => /authentication required/i.test(err.message)
    )
  })

  it("allows a valid member to connect", async () => {
    const token = signToken(MEMBER_A)
    const client = trackClient(
      await connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${token}`)
    )
    assert.equal(client.connected, true)
  })

  it("isolates activity events: a member never receives another member's activity, while an admin does", async () => {
    const memberA = trackClient(
      await connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${signToken(MEMBER_A)}`)
    )
    const memberB = trackClient(
      await connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${signToken(MEMBER_B)}`)
    )
    const admin = trackClient(
      await connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${signToken(ADMIN_USER)}`)
    )

    const memberAEvents = []
    const memberBEvents = []
    const adminEvents = []

    memberA.on("activity:new", (item) => memberAEvents.push(item))
    memberB.on("activity:new", (item) => memberBEvents.push(item))
    admin.on("activity:new", (item) => adminEvents.push(item))

    const emitted = await recordAndEmitActivity({
      actor: MEMBER_B,
      targetUserId: MEMBER_B._id,
      type: "task_created",
      entityId: new mongoose.Types.ObjectId(),
      title: "Private Member B Task",
      summary: "Member Two created a task",
    })

    await new Promise((resolve) => setTimeout(resolve, 60))

    assert.ok(emitted?.id)
    assert.equal(memberAEvents.length, 0)
    assert.equal(memberBEvents.length, 1)
    assert.equal(adminEvents.length, 1)
    assert.equal(memberBEvents[0].title, "Private Member B Task")
    assert.equal(adminEvents[0].title, "Private Member B Task")
  })

  it("rejects empty, >500 character, and HTML-only chat messages with safe acknowledgements", async () => {
    const client = trackClient(
      await connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${signToken(MEMBER_A)}`)
    )

    const emptyRes = await emitAck(client, "chat:send", { content: "   " })
    assert.equal(emptyRes.success, false)
    assert.match(emptyRes.message, /empty/i)

    const longRes = await emitAck(client, "chat:send", {
      content: "x".repeat(501),
    })
    assert.equal(longRes.success, false)
    assert.match(longRes.message, /500/)

    const htmlOnlyRes = await emitAck(client, "chat:send", {
      content: "<div><b>   </b><i></i></div>",
    })
    assert.equal(htmlOnlyRes.success, false)
    assert.match(htmlOnlyRes.message, /empty/i)
  })

  it("uses sender identity from the authenticated server user, ignoring client-spoofed fields", async () => {
    const client = trackClient(
      await connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${signToken(MEMBER_A)}`)
    )

    const ackRes = await emitAck(client, "chat:send", {
      content: "Hello workspace",
      sender: ADMIN_USER._id.toString(),
      senderName: "Spoofed Admin",
      senderRole: "admin",
    })

    assert.equal(ackRes.success, true)
    assert.equal(ackRes.message.sender, MEMBER_A._id.toString())
    assert.equal(ackRes.message.senderName, MEMBER_A.name)
    assert.equal(ackRes.message.senderRole, "member")
    assert.equal(ackRes.message.content, "Hello workspace")
  })

  it("blocks the 21st chat message within a minute via per-socket rate limiting", async () => {
    const client = trackClient(
      await connectClient(baseUrl, `${AUTH_COOKIE_NAME}=${signToken(MEMBER_A)}`)
    )

    for (let i = 1; i <= 20; i += 1) {
      const res = await emitAck(client, "chat:send", {
        content: `Message ${i}`,
      })
      assert.equal(res.success, true, `Expected message ${i} to succeed`)
    }

    const blockedRes = await emitAck(client, "chat:send", {
      content: "Message 21",
    })
    assert.equal(blockedRes.success, false)
    assert.match(blockedRes.message, /rate limit/i)
  })

  it("blocks the 6th concurrent connection for the same user", async () => {
    const cookie = `${AUTH_COOKIE_NAME}=${signToken(MEMBER_A)}`
    for (let i = 1; i <= 5; i += 1) {
      trackClient(await connectClient(baseUrl, cookie))
    }

    await assert.rejects(
      () => connectClient(baseUrl, cookie),
      (err) => /maximum concurrent connections/i.test(err.message)
    )
  })
})
