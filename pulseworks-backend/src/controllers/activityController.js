import { sanitizeValue } from "../middleware/sanitize.js"
import Activity from "../models/Activity.js"
import { activityQuerySchema } from "../schemas/activitySchema.js"

/**
 * Lists activity events newest first with pagination, scoped to all events for admins
 * or only events targeting the authenticated member.
 */
export const listActivity = async (req, res, next) => {
  try {
    const sanitizedQuery = sanitizeValue(req.query)
    const parsedQuery = activityQuerySchema.safeParse(sanitizedQuery)
    if (!parsedQuery.success) {
      return next(parsedQuery.error)
    }

    const { page, limit } = parsedQuery.data
    const filter =
      req.user.role === "admin" ? {} : { targetUser: req.user._id }

    const skip = (page - 1) * limit
    const [activities, total] = await Promise.all([
      Activity.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Activity.countDocuments(filter),
    ])

    res.status(200).json({
      success: true,
      data: activities,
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
