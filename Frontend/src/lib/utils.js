export { cn } from "cn"

/**
 * Formats an ISO timestamp into a short relative time label.
 */
export function formatRelativeTime(isoDate, nowMs = Date.now()) {
  if (!isoDate) return ""
  const timestamp = new Date(isoDate).getTime()
  if (Number.isNaN(timestamp)) return ""

  const diffSeconds = Math.max(0, Math.floor((nowMs - timestamp) / 1000))
  if (diffSeconds < 45) return "just now"

  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays}d ago`

  return new Date(timestamp).toLocaleDateString()
}
