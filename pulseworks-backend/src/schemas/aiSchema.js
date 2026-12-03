import { z } from "zod"

/**
 * Zod schema validating optional parameters for AI task summarization.
 */
export const summarizeTaskBodySchema = z
  .object({
    force: z.boolean().optional().default(false),
  })
  .strip()
