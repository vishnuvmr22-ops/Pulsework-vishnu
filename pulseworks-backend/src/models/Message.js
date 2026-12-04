import mongoose from "mongoose"
import { MAX_CHAT_MESSAGE_LENGTH } from "../schemas/chatSchema.js"

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    senderRole: {
      type: String,
      required: true,
      enum: {
        values: ["member", "admin"],
        message: "Sender role must be member or admin",
      },
    },
    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      minlength: [1, "Message cannot be empty"],
      maxlength: [
        MAX_CHAT_MESSAGE_LENGTH,
        `Message must be at most ${MAX_CHAT_MESSAGE_LENGTH} characters`,
      ],
    },
  },
  {
    timestamps: true,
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

messageSchema.index({ createdAt: -1 })

const Message = mongoose.model("Message", messageSchema)

export default Message
