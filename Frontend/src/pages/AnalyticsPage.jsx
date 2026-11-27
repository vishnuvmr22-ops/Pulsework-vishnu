import { Link } from "react-router-dom"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useTasks } from "@/context/TasksContext"

const STATUS_ROWS = [
  { key: "todo", label: "To Do" },
  { key: "in-progress", label: "In Progress" },
  { key: "done", label: "Done" },
]

const PRIORITY_ROWS = [
  { key: "high", label: "High" },
  { key: "medium", label: "Medium" },
  { key: "low", label: "Low" },
]

/**
 * Displays task summary metrics and status/priority breakdowns from shared workspace state.
 */
const AnalyticsPage = () => {
  const { tasks } = useTasks()

  const totalTasks = tasks.length
  const statusCounts = tasks.reduce(
    (acc, task) => {
      acc[task.status] = (acc[task.status] ?? 0) + 1
      return acc
    },
    { todo: 0, "in-progress": 0, done: 0 }
  )

  const priorityCounts = tasks.reduce(
    (acc, task) => {
      acc[task.priority] = (acc[task.priority] ?? 0) + 1
      return acc
    },
    { high: 0, medium: 0, low: 0 }
  )

  const completedPercent =
    totalTasks === 0 ? 0 : Math.round((statusCounts.done / totalTasks) * 100)

  const summaryCards = [
    { label: "Total Tasks", value: totalTasks },
    { label: "Completed", value: `${completedPercent}%` },
    { label: "In Progress", value: statusCounts["in-progress"] },
    { label: "To Do", value: statusCounts.todo },
  ]

  const breakdownRows = [
    ...STATUS_ROWS.map(({ key, label }) => ({
      id: `status-${key}`,
      category: "Status",
      group: label,
      count: statusCounts[key] ?? 0,
    })),
    ...PRIORITY_ROWS.map(({ key, label }) => ({
      id: `priority-${key}`,
      category: "Priority",
      group: label,
      count: priorityCounts[key] ?? 0,
    })),
  ]

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Live counts and completion breakdown across your current workspace tasks.
        </p>
      </div>

      {totalTasks === 0 ? (
        <section
          aria-label="Empty analytics state"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-8 text-center text-card-foreground"
        >
          <p className="text-sm font-medium">No tasks available to analyze.</p>
          <p className="text-xs text-muted-foreground">
            Create or import tasks on the Tasks page to view live metrics.
          </p>
          <Link to="/tasks" className={buttonVariants({ size: "sm" })}>
            Go to Tasks
          </Link>
        </section>
      ) : (
        <>
          <section
            aria-label="Task summary metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {summaryCards.map(({ label, value }) => (
              <article
                key={label}
                className="rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">
                  {value}
                </p>
              </article>
            ))}
          </section>

          <section
            aria-label="Task breakdown table"
            className="space-y-3 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
          >
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                Status &amp; Priority Breakdown
              </h2>
              <p className="text-sm text-muted-foreground">
                Distribution of tasks grouped by workflow status and priority level.
              </p>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dimension</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Tasks</TableHead>
                  <TableHead className="text-right">Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {breakdownRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="text-muted-foreground">
                      {row.category}
                    </TableCell>
                    <TableCell className="font-medium">{row.group}</TableCell>
                    <TableCell className="text-right">{row.count}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {Math.round((row.count / totalTasks) * 100)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </>
      )}
    </div>
  )
}

export default AnalyticsPage
