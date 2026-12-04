import { Router } from "express"
import { listChatMessages } from "../controllers/chatController.js"
import { protect } from "../middleware/auth.js"

const router = Router()

router.use(protect)

router.get("/messages", listChatMessages)

export default router
