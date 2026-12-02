import { z } from "zod"
import { deleteCloudinaryAsset } from "../config/cloudinary.js"
import { sanitizeValue } from "../middleware/sanitize.js"
import Task from "../models/Task.js"
import User from "../models/User.js"

const userQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strip()

const createHttpError = (statusCode, message) => {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

/**
 * Lists users sorted newest first with pagination and without password fields.
 */
export const listUsers = async (req, res, next) => {
  try {
    const sanitizedQuery = sanitizeValue(req.query)
    const parsedQuery = userQuerySchema.safeParse(sanitizedQuery)
    if (!parsedQuery.success) {
      return next(parsedQuery.error)
    }

    const { page, limit } = parsedQuery.data
    const skip = (page - 1) * limit

    const [users, total] = await Promise.all([
      User.find().select("-password").sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(),
    ])

    res.status(200).json({
      success: true,
      data: users,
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
 * Updates a target user's role while preventing admins from changing their own role.
 */
export const updateUserRole = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return next(createHttpError(400, "Administrators cannot change their own role"))
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role },
      { returnDocument: "after", runValidators: true }
    ).select("-password")

    if (!user) {
      return next(createHttpError(404, "User not found"))
    }

    res.status(200).json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
}

/**
 * Deletes a user, their tasks, and any Cloudinary attachments on those tasks.
 */
export const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return next(createHttpError(400, "Administrators cannot delete their own account"))
    }

    const user = await User.findById(req.params.id).select("-password")
    if (!user) {
      return next(createHttpError(404, "User not found"))
    }

    const userTasks = await Task.find({ owner: user._id })
    const attachmentPublicIds = userTasks.flatMap((task) =>
      (task.attachments || []).map((attachment) => attachment.publicId).filter(Boolean)
    )

    if (attachmentPublicIds.length > 0) {
      await Promise.all(
        attachmentPublicIds.map((publicId) => deleteCloudinaryAsset(publicId))
      )
    }

    await Task.deleteMany({ owner: user._id })
    await user.deleteOne()

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
      data: user,
    })
  } catch (err) {
    next(err)
  }
}
