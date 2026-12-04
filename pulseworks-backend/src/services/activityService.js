import crypto from "node:crypto"
import Activity from "../models/Activity.js"
import { getIO } from "../sockets/io.js"
import { cleanText } from "../utils/text.js"

const MAX_ACTOR_NAME_LENGTH = 80
const MAX_TITLE_LENGTH = 120
const MAX_SUMMARY_LENGTH = 300
const MAX_NOTIFICATION_MESSAGE_LENGTH = 300

const toIdString = (value) => (value ? String(value) : null)

/**
 * Persists an activity record and emits only safe fields to the target user and admin room.
 */
export const recordAndEmitActivity = async ({
  actor,
  targetUserId,
  type,
  entityId = null,
  title,
  summary,
}) => {
  try {
    const actorId = toIdString(actor?._id || actor?.id)
    const resolvedTargetId = toIdString(targetUserId) || actorId
    if (!actorId || !resolvedTargetId) {
      return null
    }

    const safeActorName =
      cleanText(actor?.name || "System", MAX_ACTOR_NAME_LENGTH) || "System"
    const safeTitle = cleanText(title || "Workspace item", MAX_TITLE_LENGTH) || "Workspace item"
    const safeSummary = cleanText(summary || safeTitle, MAX_SUMMARY_LENGTH) || safeTitle

    const activity = await Activity.create({
      actor: actorId,
      actorName: safeActorName,
      targetUser: resolvedTargetId,
      type,
      entityId: entityId || null,
      title: safeTitle,
      summary: safeSummary,
    })

    const safePayload = {
      id: activity.id,
      actor: toIdString(activity.actor),
      actorName: activity.actorName,
      targetUser: toIdString(activity.targetUser),
      type: activity.type,
      entityId: toIdString(activity.entityId),
      title: activity.title,
      summary: activity.summary,
      createdAt: activity.createdAt,
    }

    const io = getIO()
    if (io) {
      io.to(`user:${resolvedTargetId}`).to("admin").emit("activity:new", safePayload)
    }

    return safePayload
  } catch (err) {
    console.error(`Failed to record activity: ${err.message}`)
    return null
  }
}

/**
 * Emits a real-time personal notification to a specific user's room without throwing.
 */
export const emitUserNotification = (userId, payload = {}) => {
  try {
    const targetId = toIdString(userId)
    const io = getIO()
    if (!io || !targetId) {
      return null
    }

    const safeNotification = {
      id: crypto.randomUUID(),
      type: cleanText(payload.type || "info", 60) || "info",
      title: cleanText(payload.title || "Notification", MAX_TITLE_LENGTH) || "Notification",
      message: cleanText(payload.message || "", MAX_NOTIFICATION_MESSAGE_LENGTH),
      entityId: toIdString(payload.entityId),
      createdAt: new Date().toISOString(),
    }

    io.to(`user:${targetId}`).emit("notification:new", safeNotification)
    return safeNotification
  } catch (err) {
    console.error(`Failed to emit user notification: ${err.message}`)
    return null
  }
}

/**
 * Sends a notification to a task owner when an admin modifies or deletes their task.
 */
export const notifyOwnerIfAdminAction = ({ actor, ownerId, type, title, message, entityId }) => {
  const actorId = toIdString(actor?._id || actor?.id)
  const resolvedOwnerId = toIdString(ownerId)

  if (
    actor?.role === "admin" &&
    resolvedOwnerId &&
    actorId &&
    resolvedOwnerId !== actorId
  ) {
    emitUserNotification(resolvedOwnerId, {
      type,
      title,
      message,
      entityId,
    })
  }
}
