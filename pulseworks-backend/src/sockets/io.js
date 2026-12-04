let ioInstance = null

/**
 * Stores the active Socket.io server instance.
 */
export const setIO = (io) => {
  ioInstance = io
}

/**
 * Returns the active Socket.io server instance, or null if not initialized.
 */
export const getIO = () => ioInstance

/**
 * Disconnects all active sockets belonging to a user across all open tabs.
 */
export const disconnectUserSockets = (userId) => {
  if (!ioInstance || !userId) return
  ioInstance.in(`user:${String(userId)}`).disconnectSockets(true)
}

/**
 * Updates live socket role metadata and admin room membership for a user.
 */
export const refreshUserRooms = async (userId, role) => {
  if (!ioInstance || !userId) return
  const room = `user:${String(userId)}`
  const sockets = await ioInstance.in(room).fetchSockets()

  for (const socket of sockets) {
    if (socket.data?.user) {
      socket.data.user.role = role
    }
    if (role === "admin") {
      socket.join("admin")
    } else {
      socket.leave("admin")
    }
  }
}
