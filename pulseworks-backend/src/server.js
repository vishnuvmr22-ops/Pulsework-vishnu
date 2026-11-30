import env from "./config/env.js"
import connectDB from "./config/db.js"
import app from "./app.js"

const startServer = async () => {
  try {
    await connectDB()
    app.listen(env.port, () => {
      console.log(`PulseWorks API listening on port ${env.port} (${env.nodeEnv})`)
    })
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`)
    process.exit(1)
  }
}

startServer()
