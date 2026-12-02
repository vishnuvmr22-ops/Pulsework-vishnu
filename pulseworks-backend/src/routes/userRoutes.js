import { Router } from "express"
import { deleteUser, listUsers, updateUserRole } from "../controllers/userController.js"
import { authorize, protect } from "../middleware/auth.js"
import { validateBody, validateObjectId } from "../middleware/validate.js"
import { updateUserRoleSchema } from "../schemas/userSchema.js"

const router = Router()

router.use(protect, authorize("admin"))

router.get("/", listUsers)
router.patch("/:id/role", validateObjectId("id"), validateBody(updateUserRoleSchema), updateUserRole)
router.delete("/:id", validateObjectId("id"), deleteUser)

export default router
