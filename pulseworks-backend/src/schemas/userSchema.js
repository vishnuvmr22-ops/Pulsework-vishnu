import { z } from "zod"

/**
 * Zod schema for admin updates to a user's role.
 */
export const updateUserRoleSchema = z
  .object({
    role: z.enum(["member", "admin"], {
      error: "Role must be member or admin",
    }),
  })
  .strip()
