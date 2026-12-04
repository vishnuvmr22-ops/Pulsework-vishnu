import { NavLink } from "react-router-dom"
import { BarChart3, CheckSquare, MessageSquare, Settings, Users, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import { cn } from "@/lib/utils"

const BASE_NAV_ITEMS = [
  { label: "Tasks", to: "/tasks", icon: CheckSquare },
  { label: "Chat", to: "/chat", icon: MessageSquare },
  { label: "Analytics", to: "/analytics", icon: BarChart3 },
  { label: "Settings", to: "/settings", icon: Settings },
]

const ADMIN_NAV_ITEMS = [
  { label: "Users", to: "/admin/users", icon: Users },
]

/**
 * Responsive navigation sidebar: slide-over drawer on mobile, fixed rail on desktop.
 */
const Sidebar = ({ isOpen = false, onClose }) => {
  const { user } = useAuth()
  const navItems =
    user?.role === "admin"
      ? [...BASE_NAV_ITEMS, ...ADMIN_NAV_ITEMS]
      : BASE_NAV_ITEMS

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
          "fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-[transform,visibility] duration-200 ease-in-out md:sticky md:top-14 md:z-10 md:h-[calc(100vh-3.5rem)] md:translate-x-0 md:visible md:pointer-events-auto",
          isOpen
            ? "translate-x-0 visible pointer-events-auto"
            : "-translate-x-full invisible pointer-events-none"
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
          {navItems.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={label}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                )
              }
            >
              <Icon className="size-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}

export default Sidebar
