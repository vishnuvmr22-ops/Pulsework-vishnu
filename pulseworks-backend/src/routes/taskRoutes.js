import { Router } from "express"
import {
  createTask,
  deleteTask,
  deleteTaskAttachment,
  getTaskById,
  listTasks,
  updateTask,
  uploadTaskAttachment,
} from "../controllers/taskController.js"
import { protect } from "../middleware/auth.js"
import { uploadRateLimiter } from "../middleware/rateLimiter.js"
import { uploadSingleImage, validateImageMagicBytes } from "../middleware/upload.js"
import { validateBody, validateObjectId } from "../middleware/validate.js"
import { createTaskSchema, updateTaskSchema } from "../schemas/taskSchema.js"

const router = Router()

router.use(protect)

router.get("/", listTasks)
router.post("/", validateBody(createTaskSchema), createTask)
router.get("/:id", validateObjectId("id"), getTaskById)
router.patch("/:id", validateObjectId("id"), validateBody(updateTaskSchema), updateTask)
router.delete("/:id", validateObjectId("id"), deleteTask)
router.post(
  "/:id/attachments",
  validateObjectId("id"),
  uploadRateLimiter,
  uploadSingleImage,
  validateImageMagicBytes,
  uploadTaskAttachment
)
router.delete(
  "/:id/attachments/:attachmentId",
  validateObjectId("id"),
  validateObjectId("attachmentId"),
  deleteTaskAttachment
)

export default router
