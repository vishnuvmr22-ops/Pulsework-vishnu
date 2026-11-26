import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  CheckSquare,
  LayoutDashboard,
  Paperclip,
  Settings,
  Users,
  X,
} from "lucide-react"

const NAV_ITEMS = [
  { label: "Dashboard", href: "#dashboard", icon: LayoutDashboard, active: true },
  { label: "Tasks", href: "#tasks", icon: CheckSquare, active: false },
  { label: "Attachments", href: "#attachments", icon: Paperclip, active: false },
  { label: "Team", href: "#team", icon: Users, active: false },
  { label: "Settings", href: "#settings", icon: Settings, active: false },
]

/**
 * Responsive navigation sidebar: slide-over drawer on mobile, fixed rail on desktop.
 */
const Sidebar = ({ isOpen = false, onClose }) => {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-transform duration-200 ease-in-out md:sticky md:top-14 md:z-10 md:h-[calc(100vh-3.5rem)] md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4 md:hidden">
          <span className="text-sm font-semibold tracking-tight">Navigation</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </Button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {NAV_ITEMS.map(({ label, href, icon: Icon, active }) => (
            <a
              key={label}
              href={href}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{label}</span>
            </a>
          ))}
        </nav>
      </aside>
    </>
  )
}

export default Sidebar
