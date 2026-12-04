import { io } from "socket.io-client"
import { env } from "@/lib/env"

/**
 * Shared Socket.io client configured for cookie authentication without auto-connecting.
 */
const socket = io(env.apiUrl, {
  autoConnect: false,
  withCredentials: true,
})

export default socket
