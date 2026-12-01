import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { taskSchema } from "@/schemas/taskSchema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

const SELECT_CLASSES =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"

const DEFAULT_VALUES = {
  title: "",
  description: "",
  priority: "medium",
  status: "todo",
  dueDate: "",
}

/**
 * Controlled task creation form backed by react-hook-form and Zod validation.
 */
const TaskForm = ({ onAddTask }) => {
  const [submitError, setSubmitError] = useState(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    mode: "onChange",
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = async (data) => {
    setSubmitError(null)
    try {
      await onAddTask?.(data)
      reset(DEFAULT_VALUES)
    } catch (error) {
      setSubmitError(
        error instanceof Error && error.message
          ? error.message
          : "Failed to create task. Please try again."
      )
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Create Task</h2>
        <p className="text-sm text-muted-foreground">
          Add a new task to the dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="task-title">Title</Label>
          <Input
            id="task-title"
            type="text"
            placeholder="e.g. Deploy worker queue"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "task-title-error" : undefined}
            {...register("title")}
          />
          {errors.title && (
            <p
              id="task-title-error"
              role="alert"
              className="text-xs text-red-600 dark:text-red-400"
            >
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-dueDate">Due Date</Label>
          <Input
            id="task-dueDate"
            type="date"
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? "task-dueDate-error" : undefined}
            {...register("dueDate")}
          />
          {errors.dueDate && (
            <p
              id="task-dueDate-error"
              role="alert"
              className="text-xs text-red-600 dark:text-red-400"
            >
              {errors.dueDate.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="task-description">Description</Label>
        <Input
          id="task-description"
          type="text"
          placeholder="Describe the task scope (at least 10 characters)"
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "task-description-error" : undefined
          }
          {...register("description")}
        />
        {errors.description && (
          <p
            id="task-description-error"
            role="alert"
            className="text-xs text-red-600 dark:text-red-400"
          >
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="task-priority">Priority</Label>
          <select
            id="task-priority"
            className={SELECT_CLASSES}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={
              errors.priority ? "task-priority-error" : undefined
            }
            {...register("priority")}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          {errors.priority && (
            <p
              id="task-priority-error"
              role="alert"
              className="text-xs text-red-600 dark:text-red-400"
            >
              {errors.priority.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-status">Status</Label>
          <select
            id="task-status"
            className={SELECT_CLASSES}
            aria-invalid={Boolean(errors.status)}
            aria-describedby={errors.status ? "task-status-error" : undefined}
            {...register("status")}
          >
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          {errors.status && (
            <p
              id="task-status-error"
              role="alert"
              className="text-xs text-red-600 dark:text-red-400"
            >
              {errors.status.message}
            </p>
          )}
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={!isValid || isSubmitting}>
          {isSubmitting ? "Adding..." : "Add Task"}
        </Button>
      </div>
    </form>
  )
}

export default TaskForm
