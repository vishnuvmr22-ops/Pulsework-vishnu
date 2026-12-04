import Task from "../models/Task.js"
import { recordAndEmitActivity } from "../services/activityService.js"
import {
  summarizeTask as generateTaskSummary,
  summarizeWorkload as generateWorkloadSummary,
} from "../services/aiService.js"
import { buildTaskAccessFilter } from "./taskController.js"

const MAX_WORKLOAD_TASKS = 20

const createHttpError = (statusCode, message) => {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

/**
 * Summarizes a single accessible task, returning the cached summary unless force is true.
 */
export const summarizeTask = async (req, res, next) => {
  try {
    const task = await Task.findOne(buildTaskAccessFilter(req, { _id: req.params.id }))
    if (!task) {
      return next(createHttpError(404, "Task not found"))
    }

    const force = Boolean(req.body?.force)
    if (task.summary && !force) {
      return res.status(200).json({
        success: true,
        cached: true,
        data: task,
      })
    }

    const summary = await generateTaskSummary(task)
    task.summary = summary
    task.summaryGeneratedAt = new Date()
    await task.save()

    await recordAndEmitActivity({
      actor: req.user,
      targetUserId: task.owner || req.user._id,
      type: "summary_generated",
      entityId: task._id,
      title: task.title,
      summary: `${req.user.name} generated an AI summary for "${task.title}"`,
    })

    return res.status(200).json({
      success: true,
      cached: false,
      data: task,
    })
  } catch (err) {
    return next(err)
  }
}

/**
 * Summarizes up to 20 accessible tasks for the authenticated user without saving to the database.
 */
export const summarizeWorkload = async (req, res, next) => {
  try {
    const tasks = await Task.find(buildTaskAccessFilter(req))
      .sort({ createdAt: -1 })
      .limit(MAX_WORKLOAD_TASKS)

    if (tasks.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          summary: "You have no tasks to summarize.",
          taskCount: 0,
        },
      })
    }

    const summary = await generateWorkloadSummary(tasks)

    return res.status(200).json({
      success: true,
      data: {
        summary,
        taskCount: tasks.length,
      },
    })
  } catch (err) {
    return next(err)
  }
}
