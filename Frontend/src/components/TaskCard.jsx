import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Calendar } from "lucide-react"

const PRIORITY_STYLES = {
  low: "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/60 dark:text-green-300",
  medium:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300",
  high: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300",
}

const STATUS_LABELS = {
  todo: "To Do",
  "in-progress": "In Progress",
  done: "Done",
}

/**
 * Summary card for a task showing priority badge, status, due date, and action button.
 */
const TaskCard = ({ title, description, priority = "medium", status, dueDate }) => {
  const priorityKey = priority?.toLowerCase()
  const priorityClasses = PRIORITY_STYLES[priorityKey] ?? PRIORITY_STYLES.medium
  const statusLabel = STATUS_LABELS[status] ?? status

  return (
    <article className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5">
      <div className="min-w-0 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-base font-semibold leading-snug">
            {title}
          </h2>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
              priorityClasses
            )}
          >
            {priority}
          </span>
        </div>

        <p className="break-words text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
            {statusLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3.5" />
            {dueDate}
          </span>
        </div>

        <Button type="button" variant="outline" size="sm">
          View task
        </Button>
      </div>
    </article>
  )
}

export default TaskCard
