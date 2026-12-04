import { z } from "zod"

export const MAX_CHAT_MESSAGE_LENGTH = 500

/**
 * Zod schema for incoming workspace chat messages.
 */
export const chatMessageSchema = z
  .object({
    content: z
      .string({ error: "Message content is required" })
      .trim()
      .min(1, { error: "Message cannot be empty" })
      .max(MAX_CHAT_MESSAGE_LENGTH, {
        error: `Message must be at most ${MAX_CHAT_MESSAGE_LENGTH} characters`,
      }),
  })
  .strip()

/**
 * Zod schema for paginated chat history query parameters.
 */
export const chatQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(30),
  })
  .strip()
