import { useEffect, useState } from "react"
import { Outlet } from "react-router-dom"
import SystemBanner from "@/components/SystemBanner"
import Navbar from "@/components/layout/Navbar"
import Sidebar from "@/components/layout/Sidebar"

/**
 * Top-level dashboard shell combining SystemBanner, Navbar, Sidebar, and routed outlet content.
 */
const DashboardLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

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
        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
