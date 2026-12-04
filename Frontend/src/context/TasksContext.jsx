import axios from "axios"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react"
import { useAuth } from "@/context/AuthContext"
import { summarizeTask as summarizeTaskApi } from "@/services/aiService"
import {
  createTask,
  deleteAttachment as deleteTaskAttachmentApi,
  deleteTask,
  getTasks,
  updateTask as updateTaskApi,
  uploadAttachment as uploadTaskAttachmentApi,
} from "@/services/tasksService"

const TasksContext = createContext(null)

const isDuplicateTask = (existingTasks, candidate) =>
  existingTasks.some(
    (task) =>
      (candidate?.id && task.id === candidate.id) ||
      (task.title === candidate?.title &&
        task.description === candidate?.description)
  )

/**
 * Provides shared workspace task state backed by the PulseWorks API for the signed-in user.
 */
export const TasksProvider = ({ children }) => {
  const { user, isAuthLoading } = useAuth()
  const [tasks, setTasks] = useState([])
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  const refreshTasks = useCallback(() => {
    if (!user) return
    setIsLoading(true)
    setError(null)
    setAttempt((prev) => prev + 1)
  }, [user])

  useEffect(() => {
    if (isAuthLoading) {
      return
    }

    const controller = new AbortController()
    let isCurrent = true

    if (!user) {
      Promise.resolve().then(() => {
        if (!isCurrent) return
        setTasks([])
        setError(null)
        setIsLoading(false)
      })
      return () => {
        isCurrent = false
        controller.abort()
      }
    }

    Promise.resolve()
      .then(() => {
        if (!isCurrent) return
        setIsLoading(true)
        setError(null)
        return getTasks({ signal: controller.signal })
      })
      .then((loaded) => {
        if (!isCurrent || !loaded) return
        setTasks(loaded)
        setError(null)
        setIsLoading(false)
      })
      .catch((err) => {
        if (
          !isCurrent ||
          controller.signal.aborted ||
          axios.isCancel(err) ||
          err?.code === "ERR_CANCELED"
        ) {
          return
        }
        setError(
          err instanceof Error && err.message
            ? err.message
            : "Failed to load tasks."
        )
        setIsLoading(false)
      })

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [user, isAuthLoading, attempt])

  const addTask = async (newTask) => {
    const created = await createTask(newTask)
    setTasks((prev) => [created, ...prev])
    return created
  }

  const clearDone = async () => {
    const doneTasks = tasks.filter((task) => task.status === "done")
    if (doneTasks.length === 0) return

    const results = await Promise.allSettled(
      doneTasks.map((task) => deleteTask(task.id))
    )

    const deletedIds = new Set()
    let firstError = null

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        deletedIds.add(doneTasks[index].id)
      } else if (!firstError) {
        firstError = result.reason
      }
    })

    if (deletedIds.size > 0) {
      setTasks((prev) => prev.filter((task) => !deletedIds.has(task.id)))
    }

    if (firstError) {
      throw firstError
    }
  }

  const importTasks = async (incomingTasks) => {
    const items = Array.isArray(incomingTasks) ? incomingTasks : [incomingTasks]
    const seen = [...tasks]
    const uniqueIncoming = []

    for (const item of items) {
      if (!item || isDuplicateTask(seen, item)) continue
      seen.push(item)
      uniqueIncoming.push(item)
    }

    if (uniqueIncoming.length === 0) return []

    const createdTasks = []
    for (const item of uniqueIncoming) {
      const created = await createTask({
        title: item.title,
        description: item.description,
        priority: item.priority,
        status: item.status,
        dueDate: item.dueDate,
      })
      createdTasks.push(created)
    }

    setTasks((prev) => [...createdTasks, ...prev])
    return createdTasks
  }

  const uploadAttachment = async (taskId, file, options = {}) => {
    const updatedTask = await uploadTaskAttachmentApi(taskId, file, options)
    setTasks((prev) =>
      prev.map((task) => (task.id === updatedTask.id ? updatedTask : task))
    )
    return updatedTask
  }

  const removeAttachment = async (taskId, attachmentId) => {
    const updatedTask = await deleteTaskAttachmentApi(taskId, attachmentId)
    setTasks((prev) =>
      prev.map((task) => (task.id === updatedTask.id ? updatedTask : task))
    )
    return updatedTask
  }

  const summarizeTask = async (taskId, options = {}) => {
    const result = await summarizeTaskApi(taskId, options)
    setTasks((prev) =>
      prev.map((task) => (task.id === result.task.id ? result.task : task))
    )
    return result
  }

  const updateTaskStatus = async (taskId, status) => {
    const updatedTask = await updateTaskApi(taskId, { status })
    setTasks((prev) =>
      prev.map((task) => (task.id === updatedTask.id ? updatedTask : task))
    )
    return updatedTask
  }

  return (
    <TasksContext.Provider
      value={{
        tasks,
        priorityFilter,
        setPriorityFilter,
        isLoading,
        error,
        refreshTasks,
        addTask,
        clearDone,
        importTasks,
        uploadAttachment,
        removeAttachment,
        summarizeTask,
        updateTaskStatus,
      }}
    >
      {children}
    </TasksContext.Provider>
  )
}

/**
 * Accesses the shared workspace tasks context.
 */
export const useTasks = () => {
  const context = useContext(TasksContext)
  if (!context) {
    throw new Error("useTasks must be used within a TasksProvider")
  }
  return context
}
