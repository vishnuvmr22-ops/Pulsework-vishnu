import { z } from "zod"

/**
 * Zod schema for paginated activity feed query parameters.
 */
export const activityQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strip()
