import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Activity, LogOut, Menu, X } from "lucide-react"
import NotificationBell from "@/components/NotificationBell"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { env } from "@/lib/env"
import { cn } from "@/lib/utils"

/**
 * Top navigation bar with brand title, mobile sidebar toggle, user badge, and logout button.
 */
const Navbar = ({ isSidebarOpen = false, onToggleSidebar }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate("/login", { replace: true })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between gap-2 border-b border-border bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 md:hidden"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isSidebarOpen}
        >
          {isSidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>

        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Activity className="size-4" />
          </span>
          <span className="truncate text-sm font-semibold tracking-tight sm:text-base">
            {env.appName}
          </span>
        </div>
      </div>

      {user && (
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <NotificationBell />
          <span className="max-w-20 truncate text-xs font-medium text-foreground sm:max-w-48 sm:text-sm">
            {user.name}
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize",
              user.role === "admin"
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-border bg-muted text-muted-foreground"
            )}
          >
            {user.role}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoggingOut}
            onClick={handleLogout}
            aria-label="Logout"
          >
            <LogOut className="size-3.5" />
            <span className="hidden sm:inline">
              {isLoggingOut ? "Logging out..." : "Logout"}
            </span>
          </Button>
        </div>
      )}
    </header>
  )
}

export default Navbar
