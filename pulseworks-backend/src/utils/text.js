/**
 * Strips HTML tags and ASCII control characters, collapses whitespace, and caps length.
 */
export const cleanText = (value, maxLength) => {
  if (typeof value !== "string") {
    return ""
  }

  const cleaned = value
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

  if (typeof maxLength === "number" && maxLength > 0 && cleaned.length > maxLength) {
    return cleaned.slice(0, maxLength).trim()
  }

  return cleaned
}
