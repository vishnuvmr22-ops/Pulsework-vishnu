import bcrypt from "bcryptjs"
import mongoose from "mongoose"

const BCRYPT_SALT_ROUNDS = 10

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name must be at most 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ["member", "admin"],
        message: "Role must be member or admin",
      },
      default: "member",
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString()
        delete ret._id
        delete ret.__v
        delete ret.password
        delete ret.failedLoginAttempts
        delete ret.lockUntil
        return ret
      },
    },
  }
)

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return
  this.password = await bcrypt.hash(this.password, BCRYPT_SALT_ROUNDS)
})

/**
 * Compares a plaintext password candidate against the user's stored bcrypt hash.
 */
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (!this.password || typeof candidatePassword !== "string") {
    return false
  }
  return bcrypt.compare(candidatePassword, this.password)
}

const User = mongoose.model("User", userSchema)

export default User
