import { useState } from "react"
import TaskCard from "@/components/TaskCard"
import TaskForm from "@/components/TaskForm"
import { Button } from "@/components/ui/button"
import { useTasks } from "@/context/TasksContext"
import { useExternalTasks } from "@/hooks/useExternalTasks"

const PRIORITY_FILTERS = [
  { value: "high", label: "High Priority" },
  { value: "medium", label: "Medium Priority" },
  { value: "low", label: "Low Priority" },
]

/**
 * Primary workspace tasks view with filters, task creation form, task grid, and external feed.
 */
const TasksPage = () => {
  const {
    tasks,
    priorityFilter,
    setPriorityFilter,
    isLoading,
    error,
    refreshTasks,
    addTask,
    clearDone,
    importTasks,
  } = useTasks()

  const {
    data: externalTasks,
    isLoading: isExternalLoading,
    error: externalError,
    retry: retryExternal,
  } = useExternalTasks()

  const [actionError, setActionError] = useState(null)
  const [isClearingDone, setIsClearingDone] = useState(false)
  const [importingId, setImportingId] = useState(null)

  const isTaskImported = (item) =>
    tasks.some(
      (task) =>
        task.id === item.id ||
        (task.title === item.title && task.description === item.description)
    )

  const visibleTasks =
    priorityFilter === "all"
      ? tasks
      : tasks.filter((task) => task.priority === priorityFilter)

  const doneCount = tasks.filter((task) => task.status === "done").length

  const handleClearDone = async () => {
    setActionError(null)
    setIsClearingDone(true)
    try {
      await clearDone()
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to clear completed tasks."
      )
    } finally {
      setIsClearingDone(false)
    }
  }

  const handleImportTask = async (item) => {
    setActionError(null)
    setImportingId(item.id)
    try {
      await importTasks(item)
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to import task."
      )
    } finally {
      setImportingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
        <p className="text-sm text-muted-foreground">
          Manage active workspace tasks, priorities, and upcoming deadlines.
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
            variant={priorityFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setPriorityFilter("all")}
          >
            All Tasks ({tasks.length})
          </Button>
          {PRIORITY_FILTERS.map(({ value, label }) => (
            <Button
              key={value}
              type="button"
              variant={priorityFilter === value ? "default" : "outline"}
              size="sm"
              onClick={() => setPriorityFilter(value)}
            >
              {label}
            </Button>
          ))}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleClearDone}
            disabled={isClearingDone || doneCount === 0}
          >
            {isClearingDone ? "Clearing..." : "Clear Done"}
          </Button>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>{actionError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActionError(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      <TaskForm onAddTask={addTask} />

      {isLoading ? (
        <section
          aria-label="Loading tasks"
          className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground"
          role="status"
        >
          Loading workspace tasks...
        </section>
      ) : error ? (
        <section
          aria-label="Tasks load error"
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refreshTasks()}
          >
            Retry
          </Button>
        </section>
      ) : visibleTasks.length === 0 ? (
        <section
          aria-label="No matching tasks"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-8 text-center text-card-foreground"
        >
          <p className="text-sm font-medium">
            {tasks.length === 0
              ? "No tasks in the workspace yet."
              : `No ${priorityFilter} priority tasks found.`}
          </p>
          <p className="text-xs text-muted-foreground">
            Create a new task above or adjust your active priority filter.
          </p>
          {priorityFilter !== "all" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPriorityFilter("all")}
            >
              Show All Tasks
            </Button>
          )}
        </section>
      ) : (
        <section
          aria-label="Tasks"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              id={task.id}
              title={task.title}
              description={task.description}
              priority={task.priority}
              status={task.status}
              dueDate={task.dueDate}
              attachments={task.attachments ?? []}
            />
          ))}
        </section>
      )}

      <section
        aria-label="External API Feed"
        className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">External API Feed</h2>
            <p className="text-sm text-muted-foreground">
              Validated sample tasks fetched safely from the external public API.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={retryExternal}
            disabled={isExternalLoading}
          >
            {isExternalLoading ? "Loading..." : "Refresh"}
          </Button>
        </div>

        {isExternalLoading ? (
          <p className="text-sm text-muted-foreground" role="status">
            Loading external tasks...
          </p>
        ) : externalError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <span>{externalError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryExternal}
            >
              Retry
            </Button>
          </div>
        ) : externalTasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No external tasks available right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {externalTasks.map((item) => {
              const isImported = isTaskImported(item)
              const isImporting = importingId === item.id
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-background p-4"
                >
                  <div className="space-y-1.5">
                    <h3 className="break-words text-sm font-semibold">
                      {item.title}
                    </h3>
                    <p className="break-words text-xs text-muted-foreground">
                      {item.description}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Priority: <span className="capitalize">{item.priority}</span> | Status:{" "}
                      <span>{item.status}</span> | Due: <span>{item.dueDate}</span>
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant={isImported ? "secondary" : "outline"}
                      size="sm"
                      disabled={isImported || isImporting}
                      onClick={() => handleImportTask(item)}
                    >
                      {isImported
                        ? "Imported"
                        : isImporting
                          ? "Importing..."
                          : "Import to My Tasks"}
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default TasksPage
