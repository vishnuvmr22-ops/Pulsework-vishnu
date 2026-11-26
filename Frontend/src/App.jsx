import { useState } from "react"
import TaskCard from "@/components/TaskCard"
import TaskForm from "@/components/TaskForm"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { Button } from "@/components/ui/button"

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

const App = () => {
  const [tasks, setTasks] = useState(SAMPLE_TASKS)
  const [priorityFilter, setPriorityFilter] = useState("all")

  const handleAddTask = (newTask) => {
    setTasks((prev) => [
      {
        id: `task-${crypto.randomUUID()}`,
        ...newTask,
      },
      ...prev,
    ])
  }

  const handleClearDone = () => {
    setTasks((prev) => prev.filter((task) => task.status !== "done"))
  }

  const handleResetDemo = () => {
    setTasks(SAMPLE_TASKS)
    setPriorityFilter("all")
  }

  const visibleTasks =
    priorityFilter === "all"
      ? tasks
      : tasks.filter((task) => task.priority === priorityFilter)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of active workspace tasks and priorities.
          </p>
        </div>

        <section
          aria-label="Quick Actions"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs"
        >
          <span className="text-sm font-medium">Quick Actions</span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={priorityFilter === "all" ? "default" : "secondary"}
              size="sm"
              onClick={() => setPriorityFilter("all")}
            >
              All Tasks ({tasks.length})
            </Button>
            <Button
              type="button"
              variant={priorityFilter === "high" ? "default" : "outline"}
              size="sm"
              onClick={() => setPriorityFilter("high")}
            >
              High Priority
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPriorityFilter("medium")}
            >
              Medium Priority
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetDemo}
            >
              Reset
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleClearDone}
            >
              Clear Done
            </Button>
          </div>
        </section>

        <TaskForm onAddTask={handleAddTask} />

        <section
          aria-label="Tasks"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              title={task.title}
              description={task.description}
              priority={task.priority}
              status={task.status}
              dueDate={task.dueDate}
            />
          ))}
        </section>
      </div>
    </DashboardLayout>
  )
}

export default App
