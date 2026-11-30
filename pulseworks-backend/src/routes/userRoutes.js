import { Router } from "express"
import { createUser, listUsers } from "../controllers/userController.js"
import { validateBody } from "../middleware/validate.js"
import { createUserSchema } from "../schemas/userSchema.js"

const router = Router()

router.get("/", listUsers)
router.post("/", validateBody(createUserSchema), createUser)

export default router
