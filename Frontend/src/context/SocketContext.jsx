import axios from "axios"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react"
import { useAuth } from "@/context/AuthContext"
import socket from "@/lib/socket"
import { getActivityFeed } from "@/services/activityService"
import { getChatMessages } from "@/services/chatService"

const SocketContext = createContext(null)

const SEND_ACK_TIMEOUT_MS = 8000
const ACTIVITY_PAGE_LIMIT = 20
const CHAT_PAGE_LIMIT = 30

const prependUniqueById = (existing, incoming) => {
  if (!incoming?.id) return existing
  if (existing.some((item) => item.id === incoming.id)) {
    return existing
  }
  return [incoming, ...existing]
}

const appendUniqueById = (existing, incoming) => {
  if (!incoming?.id) return existing
  if (existing.some((item) => item.id === incoming.id)) {
    return existing
  }
  return [...existing, incoming]
}

const mergeUniqueById = (existing, incomingItems, { prepend = false } = {}) => {
  const seen = new Set(existing.map((item) => item.id))
  const uniqueIncoming = incomingItems.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })

  if (uniqueIncoming.length === 0) return existing
  return prepend
    ? [...uniqueIncoming, ...existing]
    : [...existing, ...uniqueIncoming]
}

/**
 * Provides authenticated Socket.io connection, live activity feed, personal notifications, and workspace chat state.
 */
export const SocketProvider = ({ children }) => {
  const { user, isAuthLoading } = useAuth()
  const [isConnected, setIsConnected] = useState(false)
  const [socketError, setSocketError] = useState(null)

  const [activities, setActivities] = useState([])
  const [activityPage, setActivityPage] = useState(1)
  const [hasMoreActivities, setHasMoreActivities] = useState(false)
  const [isLoadingActivities, setIsLoadingActivities] = useState(false)

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const [messages, setMessages] = useState([])
  const [messagePage, setMessagePage] = useState(1)
  const [hasMoreMessages, setHasMoreMessages] = useState(false)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)

  useEffect(() => {
    if (isAuthLoading) {
      return
    }

    if (!user) {
      if (socket.connected) {
        socket.disconnect()
      }

      let active = true
      Promise.resolve().then(() => {
        if (!active) return
        setIsConnected(false)
        setSocketError(null)
        setActivities([])
        setActivityPage(1)
        setHasMoreActivities(false)
        setIsLoadingActivities(false)
        setNotifications([])
        setUnreadCount(0)
        setMessages([])
        setMessagePage(1)
        setHasMoreMessages(false)
        setIsLoadingMessages(false)
      })

      return () => {
        active = false
      }
    }

    const controller = new AbortController()
    let isCurrent = true

    const handleConnect = () => {
      if (!isCurrent) return
      setIsConnected(true)
      setSocketError(null)
    }

    const handleDisconnect = () => {
      if (!isCurrent) return
      setIsConnected(false)
    }

    const handleConnectError = (err) => {
      if (!isCurrent) return
      setIsConnected(false)
      setSocketError(err?.message || "Real-time connection failed.")
    }

    const handleActivityNew = (activity) => {
      if (!isCurrent || !activity?.id) return
      setActivities((prev) => prependUniqueById(prev, activity))
    }

    const handleNotificationNew = (notification) => {
      if (!isCurrent || !notification?.id) return
      setNotifications((prev) => {
        if (prev.some((item) => item.id === notification.id)) {
          return prev
        }
        setUnreadCount((count) => count + 1)
        return [notification, ...prev]
      })
    }

    const handleChatMessage = (message) => {
      if (!isCurrent || !message?.id) return
      setMessages((prev) => appendUniqueById(prev, message))
    }

    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("connect_error", handleConnectError)
    socket.on("activity:new", handleActivityNew)
    socket.on("notification:new", handleNotificationNew)
    socket.on("chat:message", handleChatMessage)

    socket.connect()

    Promise.resolve().then(() => {
      if (!isCurrent) return
      setIsLoadingActivities(true)
      setIsLoadingMessages(true)

      getActivityFeed({
        page: 1,
        limit: ACTIVITY_PAGE_LIMIT,
        signal: controller.signal,
      })
        .then(({ items, pagination }) => {
          if (!isCurrent) return
          setActivities((prev) => mergeUniqueById(prev, items))
          setActivityPage(pagination.page)
          setHasMoreActivities(pagination.page < pagination.totalPages)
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
          setSocketError(err?.message || "Failed to load activity feed.")
        })
        .finally(() => {
          if (isCurrent) {
            setIsLoadingActivities(false)
          }
        })

      getChatMessages({
        page: 1,
        limit: CHAT_PAGE_LIMIT,
        signal: controller.signal,
      })
        .then(({ items, pagination }) => {
          if (!isCurrent) return
          const chronological = [...items].reverse()
          setMessages((prev) =>
            mergeUniqueById(prev, chronological, { prepend: true })
          )
          setMessagePage(pagination.page)
          setHasMoreMessages(pagination.page < pagination.totalPages)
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
          setSocketError(err?.message || "Failed to load chat history.")
        })
        .finally(() => {
          if (isCurrent) {
            setIsLoadingMessages(false)
          }
        })
    })

    return () => {
      isCurrent = false
      controller.abort()
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("connect_error", handleConnectError)
      socket.off("activity:new", handleActivityNew)
      socket.off("notification:new", handleNotificationNew)
      socket.off("chat:message", handleChatMessage)
      socket.disconnect()
    }
  }, [user, isAuthLoading])

  const loadMoreActivities = useCallback(async () => {
    if (!user || isLoadingActivities || !hasMoreActivities) return
    setIsLoadingActivities(true)
    try {
      const nextPage = activityPage + 1
      const { items, pagination } = await getActivityFeed({
        page: nextPage,
        limit: ACTIVITY_PAGE_LIMIT,
      })
      setActivities((prev) => mergeUniqueById(prev, items))
      setActivityPage(pagination.page)
      setHasMoreActivities(pagination.page < pagination.totalPages)
    } finally {
      setIsLoadingActivities(false)
    }
  }, [user, isLoadingActivities, hasMoreActivities, activityPage])

  const loadMoreMessages = useCallback(async () => {
    if (!user || isLoadingMessages || !hasMoreMessages) return
    setIsLoadingMessages(true)
    try {
      const nextPage = messagePage + 1
      const { items, pagination } = await getChatMessages({
        page: nextPage,
        limit: CHAT_PAGE_LIMIT,
      })
      const chronological = [...items].reverse()
      setMessages((prev) =>
        mergeUniqueById(prev, chronological, { prepend: true })
      )
      setMessagePage(pagination.page)
      setHasMoreMessages(pagination.page < pagination.totalPages)
    } finally {
      setIsLoadingMessages(false)
    }
  }, [user, isLoadingMessages, hasMoreMessages, messagePage])

  const markAllNotificationsRead = useCallback(() => {
    setUnreadCount(0)
  }, [])

  const clearNotifications = useCallback(() => {
    setNotifications([])
    setUnreadCount(0)
  }, [])

  const sendMessage = useCallback(
    (content) =>
      new Promise((resolve, reject) => {
        if (!user) {
          reject(new Error("Authentication required."))
          return
        }
        if (!socket.connected) {
          reject(new Error("Chat is disconnected. Please wait to reconnect."))
          return
        }

        socket
          .timeout(SEND_ACK_TIMEOUT_MS)
          .emit("chat:send", { content }, (err, response) => {
            if (err) {
              reject(new Error("Message send timed out. Please try again."))
              return
            }
            if (!response?.success || !response?.message) {
              reject(new Error(response?.message || "Failed to send message."))
              return
            }

            setMessages((prev) => appendUniqueById(prev, response.message))
            resolve(response.message)
          })
      }),
    [user]
  )

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        socketError,
        activities,
        hasMoreActivities,
        isLoadingActivities,
        loadMoreActivities,
        notifications,
        unreadCount,
        markAllNotificationsRead,
        clearNotifications,
        messages,
        hasMoreMessages,
        isLoadingMessages,
        loadMoreMessages,
        sendMessage,
      }}
    >
      {children}
    </SocketContext.Provider>
  )
}

/**
 * Accesses the shared Socket.io connection, activity feed, notifications, and workspace chat state.
 */
export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider")
  }
  return context
}
