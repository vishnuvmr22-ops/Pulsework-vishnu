import http from "node:http"
import mongoose from "mongoose"
import env from "./config/env.js"
import connectDB from "./config/db.js"
import app from "./app.js"
import { initSocket } from "./sockets/index.js"

const SHUTDOWN_FORCE_TIMEOUT_MS = 10000

const startServer = async () => {
  try {
    await connectDB()

    const httpServer = http.createServer(app)
    const io = initSocket(httpServer)

    let isShuttingDown = false
    const shutdown = async (signal) => {
      if (isShuttingDown) return
      isShuttingDown = true
      console.log(`Received ${signal}, shutting down gracefully...`)

      const forceTimer = setTimeout(() => {
        console.error("Graceful shutdown timed out, forcing exit.")
        process.exit(1)
      }, SHUTDOWN_FORCE_TIMEOUT_MS)
      forceTimer.unref()

      try {
        await new Promise((resolve) => {
          io.close(() => resolve())
        })
        await new Promise((resolve, reject) => {
          httpServer.close((err) => (err ? reject(err) : resolve()))
        })
        await mongoose.connection.close()
        clearTimeout(forceTimer)
        process.exit(0)
      } catch (err) {
        console.error(`Error during shutdown: ${err.message}`)
        process.exit(1)
      }
    }

    process.on("SIGINT", () => shutdown("SIGINT"))
    process.on("SIGTERM", () => shutdown("SIGTERM"))

    httpServer.listen(env.port, () => {
      console.log(`PulseWorks API listening on port ${env.port} (${env.nodeEnv})`)
    })
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`)
    process.exit(1)
  }
}

startServer()
