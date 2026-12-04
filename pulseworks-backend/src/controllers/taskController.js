import Task from "../models/Task.js"
import { deleteCloudinaryAsset, uploadImageBuffer } from "../config/cloudinary.js"
import { sanitizeValue } from "../middleware/sanitize.js"
import { taskQuerySchema } from "../schemas/taskSchema.js"
import {
  notifyOwnerIfAdminAction,
  recordAndEmitActivity,
} from "../services/activityService.js"

const MAX_ATTACHMENTS_PER_TASK = 5
const SUMMARY_INVALIDATING_FIELDS = [
  "title",
  "description",
  "priority",
  "status",
  "dueDate",
]

const createHttpError = (statusCode, message) => {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

const pickTaskFields = (body) => {
  const allowedFields = ["title", "description", "priority", "status", "dueDate"]
  const payload = {}
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      payload[field] = body[field]
    }
  }
  return payload
}

export const buildTaskAccessFilter = (req, baseFilter = {}) => {
  if (req.user?.role === "admin") {
    return { ...baseFilter }
  }
  return { ...baseFilter, owner: req.user._id }
}

/**
 * Creates a new task owned by the authenticated user.
 */
export const createTask = async (req, res, next) => {
  try {
    const payload = {
      ...pickTaskFields(req.body),
      owner: req.user._id,
    }

    const task = await Task.create(payload)

    await recordAndEmitActivity({
      actor: req.user,
      targetUserId: task.owner || req.user._id,
      type: "task_created",
      entityId: task._id,
      title: task.title,
      summary: `${req.user.name} created task "${task.title}"`,
    })

    res.status(201).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
}

/**
 * Lists tasks scoped to the authenticated user (or all tasks for admins) with pagination and filters.
 */
export const listTasks = async (req, res, next) => {
  try {
    const sanitizedQuery = sanitizeValue(req.query)
    const parsedQuery = taskQuerySchema.safeParse(sanitizedQuery)
    if (!parsedQuery.success) {
      return next(parsedQuery.error)
    }

    const { page, limit, priority, status } = parsedQuery.data
    const filter = buildTaskAccessFilter(req)
    if (priority) filter.priority = priority
    if (status) filter.status = status

    const skip = (page - 1) * limit
    const [tasks, total] = await Promise.all([
      Task.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Task.countDocuments(filter),
    ])

    res.status(200).json({
      success: true,
      data: tasks,
      pagination: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Fetches a single task by ID within the caller's ownership scope or forwards a 404 error.
 */
export const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findOne(buildTaskAccessFilter(req, { _id: req.params.id }))
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    res.status(200).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
}

/**
 * Partially updates a task by ID within the caller's ownership scope using whitelisted fields.
 */
export const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findOne(buildTaskAccessFilter(req, { _id: req.params.id }))
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    const previousStatus = task.status
    const updates = pickTaskFields(req.body)
    if (SUMMARY_INVALIDATING_FIELDS.some((field) => updates[field] !== undefined)) {
      updates.summary = null
      updates.summaryGeneratedAt = null
    }

    Object.assign(task, updates)
    await task.save()

    const isStatusChanged =
      updates.status !== undefined && updates.status !== previousStatus
    const activityType = isStatusChanged ? "task_status_changed" : "task_updated"
    const summary = isStatusChanged
      ? `${req.user.name} changed "${task.title}" status from ${previousStatus} to ${task.status}`
      : `${req.user.name} updated task "${task.title}"`

    await recordAndEmitActivity({
      actor: req.user,
      targetUserId: task.owner || req.user._id,
      type: activityType,
      entityId: task._id,
      title: task.title,
      summary,
    })

    notifyOwnerIfAdminAction({
      actor: req.user,
      ownerId: task.owner,
      type: activityType,
      title: isStatusChanged ? "Task status updated" : "Task updated",
      message: summary,
      entityId: task._id,
    })

    res.status(200).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes a task by ID (and any Cloudinary attachments) within the caller's ownership scope.
 */
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne(buildTaskAccessFilter(req, { _id: req.params.id }))
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    if (task.attachments?.length) {
      await Promise.all(
        task.attachments.map((attachment) => deleteCloudinaryAsset(attachment.publicId))
      )
    }

    await task.deleteOne()

    const summary = `${req.user.name} deleted task "${task.title}"`
    await recordAndEmitActivity({
      actor: req.user,
      targetUserId: task.owner || req.user._id,
      type: "task_deleted",
      entityId: task._id,
      title: task.title,
      summary,
    })

    notifyOwnerIfAdminAction({
      actor: req.user,
      ownerId: task.owner,
      type: "task_deleted",
      title: "Task deleted",
      message: summary,
      entityId: task._id,
    })

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      data: task,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Uploads an image attachment to Cloudinary and appends its metadata to an accessible task.
 */
export const uploadTaskAttachment = async (req, res, next) => {
  try {
    const task = await Task.findOne(buildTaskAccessFilter(req, { _id: req.params.id }))
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    if (task.attachments.length >= MAX_ATTACHMENTS_PER_TASK) {
      return next(
        createHttpError(400, `Maximum of ${MAX_ATTACHMENTS_PER_TASK} attachments per task reached`)
      )
    }

    if (!req.file) {
      return next(createHttpError(400, "Image file is required"))
    }

    const uploaded = await uploadImageBuffer(req.file.buffer)

    task.attachments.push({
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      originalName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype,
    })

    try {
      await task.save()
    } catch (saveErr) {
      try {
        await deleteCloudinaryAsset(uploaded.public_id)
      } catch {
        // Ignore cleanup failure so the original persistence error is returned.
      }
      return next(saveErr)
    }

    const summary = `${req.user.name} attached "${req.file.originalname}" to "${task.title}"`
    await recordAndEmitActivity({
      actor: req.user,
      targetUserId: task.owner || req.user._id,
      type: "attachment_added",
      entityId: task._id,
      title: task.title,
      summary,
    })

    notifyOwnerIfAdminAction({
      actor: req.user,
      ownerId: task.owner,
      type: "attachment_added",
      title: "Attachment added",
      message: summary,
      entityId: task._id,
    })

    res.status(201).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes a task attachment from Cloudinary and removes it from an accessible task.
 */
export const deleteTaskAttachment = async (req, res, next) => {
  try {
    const task = await Task.findOne(buildTaskAccessFilter(req, { _id: req.params.id }))
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    const attachment = task.attachments.id(req.params.attachmentId)
    if (!attachment) {
      return next(createHttpError(404, "Attachment not found"))
    }

    const attachmentName = attachment.originalName
    await deleteCloudinaryAsset(attachment.publicId)
    attachment.deleteOne()
    await task.save()

    const summary = `${req.user.name} removed "${attachmentName}" from "${task.title}"`
    await recordAndEmitActivity({
      actor: req.user,
      targetUserId: task.owner || req.user._id,
      type: "attachment_removed",
      entityId: task._id,
      title: task.title,
      summary,
    })

    notifyOwnerIfAdminAction({
      actor: req.user,
      ownerId: task.owner,
      type: "attachment_removed",
      title: "Attachment removed",
      message: summary,
      entityId: task._id,
    })

    res.status(200).json({
      success: true,
      message: "Attachment deleted successfully",
      data: task,
    })
  } catch (err) {
    next(err)
  }
}
