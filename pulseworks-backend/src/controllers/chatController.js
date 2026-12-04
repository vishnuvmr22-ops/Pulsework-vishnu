import { sanitizeValue } from "../middleware/sanitize.js"
import Message from "../models/Message.js"
import { chatQuerySchema } from "../schemas/chatSchema.js"

/**
 * Lists workspace chat messages newest first with pagination for authenticated users.
 */
export const listChatMessages = async (req, res, next) => {
  try {
    const sanitizedQuery = sanitizeValue(req.query)
    const parsedQuery = chatQuerySchema.safeParse(sanitizedQuery)
    if (!parsedQuery.success) {
      return next(parsedQuery.error)
    }

    const { page, limit } = parsedQuery.data
    const skip = (page - 1) * limit

    const [messages, total] = await Promise.all([
      Message.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Message.countDocuments(),
    ])

    res.status(200).json({
      success: true,
      data: messages,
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
