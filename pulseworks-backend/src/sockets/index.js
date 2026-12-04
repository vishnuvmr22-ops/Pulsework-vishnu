import jwt from "jsonwebtoken"
import { Server } from "socket.io"
import env from "../config/env.js"
import { AUTH_COOKIE_NAME } from "../middleware/auth.js"
import Message from "../models/Message.js"
import User from "../models/User.js"
import { chatMessageSchema, MAX_CHAT_MESSAGE_LENGTH } from "../schemas/chatSchema.js"
import { cleanText } from "../utils/text.js"
import { setIO } from "./io.js"

const RATE_WINDOW_MS = 60 * 1000
const MAX_HTTP_BUFFER_SIZE_BYTES = 16 * 1024
const PING_INTERVAL_MS = 25000
const PING_TIMEOUT_MS = 20000

const parseCookies = (cookieHeader = "") => {
  const cookies = {}
  if (typeof cookieHeader !== "string" || !cookieHeader) {
    return cookies
  }

  for (const part of cookieHeader.split(";")) {
    const separatorIndex = part.indexOf("=")
    if (separatorIndex === -1) continue

    const key = part.slice(0, separatorIndex).trim()
    const rawValue = part.slice(separatorIndex + 1).trim()
    if (!key) continue

    try {
      cookies[key] = decodeURIComponent(rawValue)
    } catch {
      cookies[key] = rawValue
    }
  }

  return cookies
}

const isRateLimited = (rateMap, socketId, limitPerMin) => {
  const now = Date.now()
  const cutoff = now - RATE_WINDOW_MS
  const timestamps = rateMap.get(socketId) || []
  const recent = timestamps.filter((ts) => ts > cutoff)

  if (recent.length >= limitPerMin) {
    rateMap.set(socketId, recent)
    return true
  }

  recent.push(now)
  rateMap.set(socketId, recent)
  return false
}

/**
 * Initializes Socket.io on the given HTTP server with cookie auth, rooms, and chat handlers.
 */
export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      credentials: true,
    },
    maxHttpBufferSize: MAX_HTTP_BUFFER_SIZE_BYTES,
    pingInterval: PING_INTERVAL_MS,
    pingTimeout: PING_TIMEOUT_MS,
  })

  const socketMessageTimestamps = new Map()
  setIO(io)

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || "")
      const token = cookies[AUTH_COOKIE_NAME]
      if (!token) {
        return next(new Error("Authentication required"))
      }

      const decoded = jwt.verify(token, env.jwt.secret)
      if (!decoded?.id) {
        return next(new Error("Invalid authentication token"))
      }

      const user = await User.findById(decoded.id).select("_id name role")
      if (!user) {
        return next(new Error("Authentication required"))
      }

      const userId = user._id.toString()
      const existingSockets = await io.in(`user:${userId}`).fetchSockets()
      if (existingSockets.length >= env.socket.maxConnectionsPerUser) {
        return next(new Error("Maximum concurrent connections reached"))
      }

      socket.data.user = {
        id: userId,
        name: user.name,
        role: user.role,
      }

      return next()
    } catch {
      return next(new Error("Authentication required"))
    }
  })

  io.on("connection", (socket) => {
    const user = socket.data.user
    if (!user?.id) {
      socket.disconnect(true)
      return
    }

    socket.join(`user:${user.id}`)
    socket.join("workspace")
    if (user.role === "admin") {
      socket.join("admin")
    }

    socket.on("chat:send", async (payload, cb) => {
      const ack = typeof cb === "function" ? cb : () => {}

      try {
        const currentUser = socket.data.user
        if (!currentUser?.id) {
          return ack({ success: false, message: "Authentication required" })
        }

        if (
          isRateLimited(
            socketMessageTimestamps,
            socket.id,
            env.socket.rateLimitPerMin
          )
        ) {
          return ack({
            success: false,
            message: "Rate limit exceeded. Please wait before sending more messages.",
          })
        }

        const parsed = chatMessageSchema.safeParse(payload ?? {})
        if (!parsed.success) {
          const message =
            parsed.error.issues[0]?.message || "Invalid message payload"
          return ack({ success: false, message })
        }

        const cleanedContent = cleanText(
          parsed.data.content,
          MAX_CHAT_MESSAGE_LENGTH
        )
        if (!cleanedContent) {
          return ack({ success: false, message: "Message cannot be empty" })
        }

        const saved = await Message.create({
          sender: currentUser.id,
          senderName: currentUser.name,
          senderRole: currentUser.role,
          content: cleanedContent,
        })

        const serialized = saved.toJSON()
        io.to("workspace").emit("chat:message", serialized)

        return ack({ success: true, message: serialized })
      } catch {
        return ack({
          success: false,
          message: "Failed to send message. Please try again.",
        })
      }
    })

    socket.on("disconnect", () => {
      socketMessageTimestamps.delete(socket.id)
    })
  })

  return io
}
