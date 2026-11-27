import { createContext, useContext, useState } from "react"

const SAMPLE_TASKS = [
  {
    id: "task-1",
    title: "Configure inference pipeline",
    description:
      "Connect the model routing worker to the staging queue and verify latency thresholds.",
    priority: "high",
    status: "in-progress",
    dueDate: "2026-11-29",
  },
  {
    id: "task-2",
    title: "Audit attachment uploads",
    description:
      "Validate MIME type checks and size limits on incoming workspace file attachments.",
    priority: "medium",
    status: "todo",
    dueDate: "2026-12-02",
  },
  {
    id: "task-3",
    title: "Update team role permissions",
    description:
      "Review read-only viewer scopes for external collaborators before onboarding.",
    priority: "low",
    status: "done",
    dueDate: "2026-12-05",
  },
]

const TasksContext = createContext(null)

/**
 * Provides shared workspace task state and actions across routed pages.
 */
export const TasksProvider = ({ children }) => {
  const [tasks, setTasks] = useState(SAMPLE_TASKS)
  const [priorityFilter, setPriorityFilter] = useState("all")

  const addTask = (newTask) => {
    setTasks((prev) => [
      {
        id: `task-${crypto.randomUUID()}`,
        ...newTask,
      },
      ...prev,
    ])
  }

  const clearDone = () => {
    setTasks((prev) => prev.filter((task) => task.status !== "done"))
  }

  const resetDemo = () => {
    setTasks(SAMPLE_TASKS)
    setPriorityFilter("all")
  }

  const importTasks = (incomingTasks) => {
    const items = Array.isArray(incomingTasks) ? incomingTasks : [incomingTasks]
    setTasks((prev) => {
      const existingIds = new Set(prev.map((task) => task.id))
      const uniqueIncoming = []

      for (const item of items) {
        if (!item?.id || existingIds.has(item.id)) continue
        existingIds.add(item.id)
        uniqueIncoming.push(item)
      }

      if (uniqueIncoming.length === 0) return prev
      return [...uniqueIncoming, ...prev]
    })
  }

  return (
    <TasksContext.Provider
      value={{
        tasks,
        priorityFilter,
        setPriorityFilter,
        addTask,
        clearDone,
        resetDemo,
        importTasks,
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
