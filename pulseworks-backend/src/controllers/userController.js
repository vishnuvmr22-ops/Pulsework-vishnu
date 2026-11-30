import { z } from "zod"
import User from "../models/User.js"
import { sanitizeValue } from "../middleware/sanitize.js"

const userQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strip()

/**
 * Creates a user with hashed password and returns public user fields only.
 */
export const createUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body

    const existingUser = await User.exists({ email })
    if (existingUser) {
      const error = new Error("Duplicate value for email")
      error.statusCode = 409
      return next(error)
    }

    const user = await User.create({ name, email, password })
    res.status(201).json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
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
