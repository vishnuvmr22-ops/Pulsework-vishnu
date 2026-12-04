import { useEffect, useState } from "react"
import { Activity, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSocket } from "@/context/SocketContext"
import { cn, formatRelativeTime } from "@/lib/utils"

const ACTIVITY_LABELS = {
  task_created: "Created",
  task_updated: "Updated",
  task_status_changed: "Status",
  task_deleted: "Deleted",
  attachment_added: "Attachment",
  attachment_removed: "Attachment",
  summary_generated: "AI Summary",
  role_updated: "Role",
}

/**
 * Collapsible live activity feed panel rendered below Quick Actions on TasksPage.
 */
const ActivityFeedPanel = () => {
  const {
    isConnected,
    socketError,
    activities,
    hasMoreActivities,
    isLoadingActivities,
    loadMoreActivities,
  } = useSocket()

  const [isExpanded, setIsExpanded] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    if (!isExpanded) return
    const tick = setInterval(() => setNowMs(Date.now()), 30000)
    return () => clearInterval(tick)
  }, [isExpanded])

  const handleToggle = () => {
    setNowMs(Date.now())
    setIsExpanded((prev) => !prev)
  }

  const handleLoadMore = async () => {
    setLoadMoreError(null)
    try {
      await loadMoreActivities()
    } catch (err) {
      setLoadMoreError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to load older activity."
      )
    }
  }

  return (
    <section
      aria-label="Live Activity Feed"
      className="rounded-xl border border-border bg-card text-card-foreground shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Activity className="size-4 shrink-0 text-primary" />
          <h2 className="text-sm font-semibold">Live Activity Feed</h2>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {activities.length}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
              isConnected
                ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/60 dark:text-green-300"
                : "border-border bg-muted text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                isConnected ? "bg-green-500" : "bg-muted-foreground"
              )}
            />
            {isConnected ? "Live" : "Offline"}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={isExpanded}
          onClick={handleToggle}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="size-3.5" />
              Hide Feed
            </>
          ) : (
            <>
              <ChevronDown className="size-3.5" />
              Show Feed
            </>
          )}
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-3 border-t border-border p-4">
          {(socketError || loadMoreError) && (
            <p
              role="alert"
              className="break-words rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {loadMoreError || socketError}
            </p>
          )}

          {isLoadingActivities && activities.length === 0 ? (
            <p
              role="status"
              className="py-4 text-center text-sm text-muted-foreground"
            >
              Loading workspace activity...
            </p>
          ) : activities.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No activity recorded yet. Create or update a task to see live updates.
            </p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {activities.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="break-words text-sm text-foreground">
                      {item.summary}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                        {ACTIVITY_LABELS[item.type] || "Activity"}
                      </span>
                      <span>by {item.actorName}</span>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelativeTime(item.createdAt, nowMs)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {hasMoreActivities && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLoadingActivities}
                onClick={handleLoadMore}
              >
                {isLoadingActivities ? "Loading..." : "Load more"}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default ActivityFeedPanel
