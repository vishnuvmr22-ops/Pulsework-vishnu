import { useEffect, useRef, useState } from "react"
import { Bell, CheckCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSocket } from "@/context/SocketContext"
import { formatRelativeTime } from "@/lib/utils"

/**
 * Navbar notification bell with unread count badge and accessible dropdown list.
 */
const NotificationBell = () => {
  const { notifications, unreadCount, markAllNotificationsRead } = useSocket()
  const [isOpen, setIsOpen] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const containerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return

    const tick = setInterval(() => {
      setNowMs(Date.now())
    }, 30000)

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      clearInterval(tick)
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const handleToggle = () => {
    setNowMs(Date.now())
    setIsOpen((prev) => !prev)
  }

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={handleToggle}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="relative"
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <div
          role="region"
          aria-label="Notifications list"
          className="fixed top-15 right-3 left-3 z-50 rounded-xl border border-border bg-card text-card-foreground shadow-lg sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-2 sm:w-80"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
            <span className="text-sm font-semibold">Notifications</span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={unreadCount === 0}
              onClick={markAllNotificationsRead}
            >
              <CheckCheck className="size-3.5" />
              Mark all read
            </Button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {notifications.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">
                No notifications yet.
              </p>
            ) : (
              notifications.map((item) => (
                <div key={item.id} className="space-y-1 px-3.5 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-foreground">
                      {item.title}
                    </p>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatRelativeTime(item.createdAt, nowMs)}
                    </span>
                  </div>
                  {item.message && (
                    <p className="break-words text-xs leading-relaxed text-muted-foreground">
                      {item.message}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationBell
