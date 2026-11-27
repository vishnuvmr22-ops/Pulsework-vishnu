import axios from "axios"
import { useCallback, useEffect, useState } from "react"
import { fetchExternalTasks } from "@/services/externalTasksService"

/**
 * Fetches and manages external API tasks with AbortController cleanup and retry support.
 */
export function useExternalTasks() {
  const [data, setData] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  const retry = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setAttempt((prev) => prev + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    fetchExternalTasks({ signal: controller.signal })
      .then((tasks) => {
        if (!isCurrent) return
        setData(tasks)
        setError(null)
        setIsLoading(false)
      })
      .catch((err) => {
        if (
          !isCurrent ||
          controller.signal.aborted ||
          axios.isCancel(err) ||
          err?.code === "ERR_CANCELED"
        ) {
          return
        }
        setError(
          err instanceof Error ? err.message : "Failed to load external tasks."
        )
        setIsLoading(false)
      })

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [attempt])

  return { data, isLoading, error, retry }
}
