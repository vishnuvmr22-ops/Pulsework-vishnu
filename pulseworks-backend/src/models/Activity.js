import mongoose from "mongoose"
import env from "../config/env.js"

export const ACTIVITY_TYPES = [
  "task_created",
  "task_updated",
  "task_status_changed",
  "task_deleted",
  "attachment_added",
  "attachment_removed",
  "summary_generated",
  "role_updated",
]

const activitySchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: {
        values: ACTIVITY_TYPES,
        message: "Unsupported activity type",
      },
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString()
        delete ret._id
        delete ret.__v
        return ret
      },
    },
  }
)

activitySchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: env.activityTtlDays * 24 * 60 * 60 }
)
activitySchema.index({ targetUser: 1, createdAt: -1 })
activitySchema.index({ createdAt: -1 })

const Activity = mongoose.model("Activity", activitySchema)

export default Activity
