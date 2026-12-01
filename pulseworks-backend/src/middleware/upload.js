import path from "node:path"
import { fileTypeFromBuffer } from "file-type"
import multer from "multer"

export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
])

const createBadRequestError = (message) => {
  const error = new Error(message)
  error.statusCode = 400
  return error
}

/**
 * Sanitizes an uploaded filename to a safe basename up to 100 characters.
 */
export const sanitizeOriginalFilename = (filename) => {
  const normalized = String(filename || "attachment").replace(/\\/g, "/")
  const base = path.posix.basename(normalized)
  const stripped = base
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._]+/, "")

  if (!stripped) {
    return "attachment"
  }

  if (stripped.length <= 100) {
    return stripped
  }

  const ext = path.posix.extname(stripped)
  if (ext && ext.length < 20) {
    const stem = stripped.slice(0, 100 - ext.length)
    return `${stem}${ext}`
  }

  return stripped.slice(0, 100)
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_ATTACHMENT_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      return cb(
        createBadRequestError(
          "Unsupported file type. Only JPEG, PNG, WebP, and GIF images are allowed."
        )
      )
    }
    return cb(null, true)
  },
})

/**
 * Multer middleware accepting a single image file in the "file" field.
 */
export const uploadSingleImage = upload.single("file")

/**
 * Validates the uploaded file buffer's magic bytes and sanitizes its filename.
 */
export const validateImageMagicBytes = async (req, _res, next) => {
  try {
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      return next(createBadRequestError("Image file is required"))
    }

    const detected = await fileTypeFromBuffer(req.file.buffer)
    if (
      !detected ||
      !ALLOWED_IMAGE_MIME_TYPES.has(detected.mime) ||
      detected.mime !== req.file.mimetype
    ) {
      return next(
        createBadRequestError(
          "Invalid image file content. File signature must match an allowed image type (JPEG, PNG, WebP, GIF)."
        )
      )
    }

    req.file.originalname = sanitizeOriginalFilename(req.file.originalname)
    next()
  } catch (err) {
    next(err)
  }
}
