import { Navigate, Route, Routes } from "react-router-dom"
import AdminRoute from "@/components/AdminRoute"
import ProtectedRoute from "@/components/ProtectedRoute"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { AuthProvider } from "@/context/AuthContext"
import { SocketProvider } from "@/context/SocketContext"
import { TasksProvider } from "@/context/TasksContext"
import AdminUsersPage from "@/pages/AdminUsersPage"
import AnalyticsPage from "@/pages/AnalyticsPage"
import ChatPage from "@/pages/ChatPage"
import LoginPage from "@/pages/LoginPage"
import NotFoundPage from "@/pages/NotFoundPage"
import RegisterPage from "@/pages/RegisterPage"
import SettingsPage from "@/pages/SettingsPage"
import TasksPage from "@/pages/TasksPage"

const App = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <TasksProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route index element={<Navigate to="/tasks" replace />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />

                <Route element={<AdminRoute />}>
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </TasksProvider>
      </SocketProvider>
    </AuthProvider>
  )
}

export default App
