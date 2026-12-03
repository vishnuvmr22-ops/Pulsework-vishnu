import { useCallback, useEffect, useState } from "react"

const DEFAULT_RATE_LIMIT_SECONDS = 60

/**
 * Manages a 1-second retry countdown for HTTP 429 responses and normalizes AI error messages.
 */
export function useAiCooldown() {
  const [cooldownSeconds, setCooldownSeconds] = useState(0)
  const [errorMessage, setErrorMessage] = useState(null)

  const isCoolingDown = cooldownSeconds > 0

  useEffect(() => {
    if (!isCoolingDown) {
      return undefined
    }

    const intervalId = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          setErrorMessage(null)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(intervalId)
  }, [isCoolingDown])

  const handleAiError = useCallback((error, fallbackMessage) => {
    if (error?.status === 429) {
      const waitSeconds =
        typeof error.retryAfter === "number" && error.retryAfter > 0
          ? Math.ceil(error.retryAfter)
          : DEFAULT_RATE_LIMIT_SECONDS
      setCooldownSeconds(waitSeconds)
      setErrorMessage(null)
      return
    }

    setErrorMessage(
      error instanceof Error && error.message ? error.message : fallbackMessage
    )
  }, [])

  const clearError = useCallback(() => {
    setErrorMessage(null)
  }, [])

  const activeError = isCoolingDown
    ? `Too many requests, try again in ${cooldownSeconds} seconds`
    : errorMessage

  return {
    cooldownSeconds,
    isCoolingDown,
    activeError,
    handleAiError,
    clearError,
  }
}
