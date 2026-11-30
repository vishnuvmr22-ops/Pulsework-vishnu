import Task from "../models/Task.js"
import User from "../models/User.js"
import { sanitizeValue } from "../middleware/sanitize.js"
import { taskQuerySchema } from "../schemas/taskSchema.js"

const createHttpError = (statusCode, message) => {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

const pickTaskFields = (body) => {
  const allowedFields = ["title", "description", "priority", "status", "dueDate", "owner"]
  const payload = {}
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      payload[field] = body[field]
    }
  }
  return payload
}

/**
 * Creates a new task from validated, whitelisted request fields.
 */
export const createTask = async (req, res, next) => {
  try {
    const payload = pickTaskFields(req.body)

    if (payload.owner) {
      const ownerExists = await User.exists({ _id: payload.owner })
      if (!ownerExists) {
        return next(createHttpError(404, "Owner user not found"))
      }
    }

    const task = await Task.create(payload)
    res.status(201).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
}

/**
 * Lists tasks with sanitized pagination and priority/status filters sorted newest first.
 */
export const listTasks = async (req, res, next) => {
  try {
    const sanitizedQuery = sanitizeValue(req.query)
    const parsedQuery = taskQuerySchema.safeParse(sanitizedQuery)
    if (!parsedQuery.success) {
      return next(parsedQuery.error)
    }

    const { page, limit, priority, status } = parsedQuery.data
    const filter = {}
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
 * Fetches a single task by ID or forwards a 404 error.
 */
export const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    res.status(200).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
}

/**
 * Partially updates a task by ID using only whitelisted fields.
 */
export const updateTask = async (req, res, next) => {
  try {
    const updates = pickTaskFields(req.body)

    if (updates.owner) {
      const ownerExists = await User.exists({ _id: updates.owner })
      if (!ownerExists) {
        return next(createHttpError(404, "Owner user not found"))
      }
    }

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    })

    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    res.status(200).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes a task by ID or forwards a 404 error.
 */
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id)
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      data: task,
    })
  } catch (err) {
    next(err)
  }
}
