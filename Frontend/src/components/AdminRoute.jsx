import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"

/**
 * Route guard restricting access to authenticated admin users.
 */
const AdminRoute = ({ children }) => {
  const { user, isAuthLoading } = useAuth()
  const location = useLocation()

  if (isAuthLoading) {
    return (
      <div
        role="status"
        className="flex min-h-[50vh] items-center justify-center p-6 text-sm text-muted-foreground"
      >
        Checking permissions...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (user.role !== "admin") {
    return (
      <Navigate
        to="/tasks"
        replace
        state={{ accessError: "Not allowed: admin access required." }}
      />
    )
  }

  return children ?? <Outlet />
}

export default AdminRoute
