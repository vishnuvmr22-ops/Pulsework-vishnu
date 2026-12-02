import axios from "axios"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { setUnauthorizedHandler } from "@/lib/apiClient"
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "@/services/authService"

const AuthContext = createContext(null)

/**
 * Provides authenticated user session state backed by HttpOnly cookies.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    getCurrentUser({ signal: controller.signal })
      .then((currentUser) => {
        if (!isCurrent) return
        setUser(currentUser)
      })
      .catch((err) => {
        if (
          !isCurrent ||
          controller.signal.aborted ||
          axios.isCancel(err) ||
          err?.code === "ERR_CANCELED"
        ) {
          return
        }
        setUser(null)
      })
      .finally(() => {
        if (isCurrent) {
          setIsAuthLoading(false)
        }
      })

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      if (location.pathname !== "/login") {
        navigate("/login", { replace: true })
      }
    })

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [location.pathname, navigate])

  const login = useCallback(async (credentials) => {
    const loggedInUser = await loginUser(credentials)
    setUser(loggedInUser)
    return loggedInUser
  }, [])

  const register = useCallback(async (payload) => {
    const registeredUser = await registerUser(payload)
    setUser(registeredUser)
    return registeredUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutUser()
    } finally {
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Accesses the shared authentication context.
 */
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
