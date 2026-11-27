import { Navigate, Route, Routes } from "react-router-dom"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { TasksProvider } from "@/context/TasksContext"
import AnalyticsPage from "@/pages/AnalyticsPage"
import NotFoundPage from "@/pages/NotFoundPage"
import SettingsPage from "@/pages/SettingsPage"
import TasksPage from "@/pages/TasksPage"

const App = () => {
  return (
    <TasksProvider>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="/tasks" replace />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </TasksProvider>
  )
}

export default App
