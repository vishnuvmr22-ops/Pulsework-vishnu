import { Button } from "@/components/ui/button"
import { env } from "@/lib/env"
import { Activity, Menu, X } from "lucide-react"

/**
 * Top navigation bar with brand title, mobile sidebar toggle, and user avatar.
 */
const Navbar = ({ isSidebarOpen = false, onToggleSidebar }) => {
  return (
    <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:px-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isSidebarOpen}
        >
          {isSidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>

        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Activity className="size-4" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            {env.appName}
          </span>
        </div>
      </div>

      <div
        className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground select-none"
        title="User profile"
        aria-label="User avatar"
      >
        PW
      </div>
    </header>
  )
}

export default Navbar
