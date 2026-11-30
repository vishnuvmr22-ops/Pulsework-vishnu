import mongoose from "mongoose"
import env from "./env.js"

/**
 * Connects Mongoose to MongoDB using the validated MONGO_URI.
 */
const connectDB = async (uri = env.mongoUri) => {
  const connection = await mongoose.connect(uri)
  console.log(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`)
  return connection
}

export default connectDB
