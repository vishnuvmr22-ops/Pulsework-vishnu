import { afterAll, afterEach, beforeAll } from "@jest/globals"
import { MongoMemoryServer } from "mongodb-memory-server"
import mongoose from "mongoose"

let mongoServer = null
let activeInMemoryUri = null

const assertInMemoryConnection = () => {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to run test DB operations outside NODE_ENV=test")
  }

  if (!mongoServer || !activeInMemoryUri) {
    throw new Error("MongoMemoryServer is not active")
  }

  const expected = new URL(activeInMemoryUri)
  const expectedPort = Number(expected.port)
  const conn = mongoose.connection

  if (
    conn.readyState !== 1 ||
    conn.host !== expected.hostname ||
    conn.port !== expectedPort ||
    conn.name === "pulseworks"
  ) {
    throw new Error(
      `Safety abort: Mongoose is connected to ${conn.host}:${conn.port}/${conn.name} instead of the in-memory test database`
    )
  }
}

/**
 * Starts an isolated in-memory MongoDB instance and connects Mongoose to it.
 */
export const connectTestDB = async () => {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to start test database when NODE_ENV is not test")
  }

  mongoServer = await MongoMemoryServer.create()
  activeInMemoryUri = mongoServer.getUri()

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
  }

  await mongoose.connect(activeInMemoryUri)
  assertInMemoryConnection()
  return activeInMemoryUri
}

/**
 * Deletes all documents from every collection in the in-memory test database.
 */
export const clearTestDB = async () => {
  assertInMemoryConnection()
  const collections = Object.values(mongoose.connection.collections)
  await Promise.all(collections.map((collection) => collection.deleteMany({})))
}

/**
 * Closes Mongoose and stops the in-memory MongoDB instance.
 */
export const disconnectTestDB = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close()
    }
  } finally {
    if (mongoServer) {
      await mongoServer.stop()
    }
    mongoServer = null
    activeInMemoryUri = null
  }
}

/**
 * Registers Jest lifecycle hooks for an isolated in-memory database per test suite.
 */
export const setupTestDB = () => {
  beforeAll(async () => {
    await connectTestDB()
  })

  afterEach(async () => {
    await clearTestDB()
  })

  afterAll(async () => {
    await disconnectTestDB()
  })
}
