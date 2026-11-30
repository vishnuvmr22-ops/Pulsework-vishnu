const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"])

/**
 * Recursively removes NoSQL operator/dot keys ($ / .) and strips HTML tags from strings.
 */
export const sanitizeValue = (value) => {
  if (typeof value === "string") {
    return value.replace(/<[^>]*>/g, "")
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue)
  }

  if (value !== null && typeof value === "object") {
    const cleaned = {}
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".") || BLOCKED_KEYS.has(key)) {
        continue
      }
      cleaned[key] = sanitizeValue(val)
    }
    return cleaned
  }

  return value
}

/**
 * Sanitizes req.body and req.params without mutating Express 5's read-only req.query.
 */
const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body)
  }

  if (req.params && typeof req.params === "object") {
    for (const key of Object.keys(req.params)) {
      if (key.startsWith("$") || key.includes(".") || BLOCKED_KEYS.has(key)) {
        delete req.params[key]
        continue
      }
      req.params[key] = sanitizeValue(req.params[key])
    }
  }

  next()
}

export default sanitizeRequest
