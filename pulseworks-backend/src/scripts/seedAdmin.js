import mongoose from "mongoose"
import connectDB from "../config/db.js"
import env from "../config/env.js"
import Task from "../models/Task.js"
import User from "../models/User.js"

/**
 * Idempotently ensures the configured admin account exists and owns any ownerless tasks.
 */
const seedAdmin = async () => {
  const { name, email, password } = env.seedAdmin

  if (!name || !email || !password) {
    console.error(
      "Missing SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, or SEED_ADMIN_PASSWORD in environment."
    )
    process.exitCode = 1
    return
  }

  try {
    await connectDB()

    let admin = await User.findOne({ email })
    if (!admin) {
      admin = await User.create({
        name,
        email,
        password,
        role: "admin",
      })
      console.log(`Seeded admin user: ${admin.email}`)
    } else if (admin.role !== "admin") {
      admin.role = "admin"
      await admin.save()
      console.log(`Promoted existing user to admin: ${admin.email}`)
    } else {
      console.log(`Admin user already exists: ${admin.email}`)
    }

    const backfill = await Task.updateMany(
      { $or: [{ owner: { $exists: false } }, { owner: null }] },
      { $set: { owner: admin._id } }
    )
    console.log(
      `Assigned ${backfill.modifiedCount} ownerless task(s) to ${admin.email}`
    )
  } catch (error) {
    console.error(`Admin seed failed: ${error.message}`)
    process.exitCode = 1
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  }
}

seedAdmin()
