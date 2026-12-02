import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"

/**
 * Route guard that waits for startup auth verification and redirects unauthenticated users to /login.
 */
const ProtectedRoute = ({ children }) => {
  const { user, isAuthLoading } = useAuth()
  const location = useLocation()

  if (isAuthLoading) {
    return (
      <div
        role="status"
        className="flex min-h-[50vh] items-center justify-center p-6 text-sm text-muted-foreground"
      >
        Checking session...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children ?? <Outlet />
}

export default ProtectedRoute
