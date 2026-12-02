import { useEffect, useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import SystemBanner from "@/components/SystemBanner"
import Navbar from "@/components/layout/Navbar"
import Sidebar from "@/components/layout/Sidebar"
import { Button } from "@/components/ui/button"

/**
 * Top-level dashboard shell combining SystemBanner, Navbar, Sidebar, and routed outlet content.
 */
const DashboardLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const accessError = location.state?.accessError

  useEffect(() => {
    if (!isSidebarOpen) return

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsSidebarOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isSidebarOpen])

  const dismissAccessError = () => {
    navigate(location.pathname, { replace: true, state: null })
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <SystemBanner />
      <Navbar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
      />
      <div className="flex">
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
        <main className="min-w-0 flex-1 space-y-4 p-4 md:p-6 lg:p-8">
          {accessError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <span>{accessError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={dismissAccessError}
              >
                Dismiss
              </Button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
