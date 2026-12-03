import mongoose from "mongoose"

const attachmentSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, "Attachment URL is required"],
      trim: true,
      match: [/^https:\/\/.+/, "Attachment URL must use HTTPS"],
    },
    publicId: {
      type: String,
      required: [true, "Cloudinary publicId is required"],
      trim: true,
    },
    originalName: {
      type: String,
      required: [true, "Original filename is required"],
      trim: true,
      maxlength: [100, "Original filename must be at most 100 characters"],
    },
    size: {
      type: Number,
      required: [true, "Attachment size is required"],
      min: [1, "Attachment size must be positive"],
      max: [5 * 1024 * 1024, "Attachment size cannot exceed 5 MB"],
    },
    mimeType: {
      type: String,
      required: [true, "Attachment MIME type is required"],
      enum: {
        values: ["image/jpeg", "image/png", "image/webp", "image/gif"],
        message: "Attachment MIME type must be jpeg, png, webp, or gif",
      },
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString()
        delete ret._id
        return ret
      },
    },
  }
)

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [80, "Title must be at most 80 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [300, "Description must be at most 300 characters"],
    },
    priority: {
      type: String,
      required: [true, "Priority is required"],
      enum: {
        values: ["low", "medium", "high"],
        message: "Priority must be low, medium, or high",
      },
    },
    status: {
      type: String,
      enum: {
        values: ["todo", "in-progress", "done"],
        message: "Status must be todo, in-progress, or done",
      },
      default: "todo",
    },
    dueDate: {
      type: String,
      required: [true, "Due date is required"],
      trim: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Due date must be formatted as YYYY-MM-DD"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
      validate: {
        validator: (items) => items.length <= 5,
        message: "A task can have at most 5 attachments",
      },
    },
    summary: {
      type: String,
      default: null,
      trim: true,
      maxlength: [1000, "Summary must be at most 1000 characters"],
    },
    summaryGeneratedAt: {
      type: Date,
      default: null,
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

taskSchema.index({ status: 1, priority: 1 })
taskSchema.index({ owner: 1, createdAt: -1 })

const Task = mongoose.model("Task", taskSchema)

export default Task
