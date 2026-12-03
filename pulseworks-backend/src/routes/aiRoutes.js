import { Router } from "express"
import { summarizeTask, summarizeWorkload } from "../controllers/aiController.js"
import { protect } from "../middleware/auth.js"
import { aiDailyCap, aiRateLimiter } from "../middleware/rateLimiter.js"
import { validateBody, validateObjectId } from "../middleware/validate.js"
import { summarizeTaskBodySchema } from "../schemas/aiSchema.js"

const router = Router()

router.use(protect, aiRateLimiter, aiDailyCap)

router.post("/tasks/summarize-workload", summarizeWorkload)
router.post(
  "/tasks/:id/summarize",
  validateObjectId("id"),
  validateBody(summarizeTaskBodySchema),
  summarizeTask
)

export default router
