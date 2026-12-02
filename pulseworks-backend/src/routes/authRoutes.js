import { Router } from "express"
import { getMe, login, logout, register } from "../controllers/authController.js"
import { protect } from "../middleware/auth.js"
import { authRateLimiter } from "../middleware/rateLimiter.js"
import { validateBody } from "../middleware/validate.js"
import { loginSchema, registerSchema } from "../schemas/authSchema.js"

const router = Router()

router.post("/register", authRateLimiter, validateBody(registerSchema), register)
router.post("/login", authRateLimiter, validateBody(loginSchema), login)
router.post("/logout", logout)
router.get("/me", protect, getMe)

export default router
