import { Router } from "express"
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from "../controllers/taskController.js"
import { validateBody, validateObjectId } from "../middleware/validate.js"
import { createTaskSchema, updateTaskSchema } from "../schemas/taskSchema.js"

const router = Router()

router.get("/", listTasks)
router.post("/", validateBody(createTaskSchema), createTask)
router.get("/:id", validateObjectId("id"), getTaskById)
router.patch("/:id", validateObjectId("id"), validateBody(updateTaskSchema), updateTask)
router.delete("/:id", validateObjectId("id"), deleteTask)

export default router
