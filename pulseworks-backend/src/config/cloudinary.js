import { v2 as cloudinary } from "cloudinary"
import env from "./env.js"

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
})

const createCloudinaryError = (message) => {
  const error = new Error(message)
  error.name = "CloudinaryError"
  error.statusCode = 502
  return error
}

/**
 * Uploads an image buffer to Cloudinary via upload_stream using HTTPS URLs.
 */
export const uploadImageBuffer = (buffer, options = {}) => {
  const uploadOptions = {
    folder: "pulseworks/tasks",
    resource_type: "image",
    secure: true,
    ...options,
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error || !result?.secure_url || !result?.public_id) {
        return reject(createCloudinaryError("Image upload service failed"))
      }

      if (!result.secure_url.startsWith("https://")) {
        return reject(createCloudinaryError("Image upload did not return an HTTPS URL"))
      }

      return resolve(result)
    })

    stream.on("error", () => {
      reject(createCloudinaryError("Image upload stream failed"))
    })

    stream.end(buffer)
  })
}

/**
 * Deletes an uploaded image asset from Cloudinary by its public_id.
 */
export const deleteCloudinaryAsset = async (publicId) => {
  if (!publicId) {
    throw createCloudinaryError("Missing Cloudinary publicId")
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
    })

    if (result?.result && result.result !== "ok" && result.result !== "not found") {
      throw createCloudinaryError("Failed to delete image from Cloudinary")
    }

    return result
  } catch (error) {
    if (error.name === "CloudinaryError") {
      throw error
    }
    throw createCloudinaryError("Failed to delete image from Cloudinary")
  }
}

export default cloudinary
