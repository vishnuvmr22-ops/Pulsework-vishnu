import { useState } from "react"
import SystemBanner from "@/components/SystemBanner"
import Navbar from "@/components/layout/Navbar"
import Sidebar from "@/components/layout/Sidebar"

/**
 * Top-level dashboard shell combining SystemBanner, Navbar, Sidebar, and main content.
 */
const DashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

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
        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}

export default DashboardLayout
