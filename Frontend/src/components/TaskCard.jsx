import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { useTasks } from "@/context/TasksContext"
import { useAiCooldown } from "@/hooks/useAiCooldown"
import { cn } from "@/lib/utils"
import { Calendar, Paperclip, Sparkles, Trash2, Upload } from "lucide-react"

const MAX_ATTACHMENTS = 5
const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
])

const PRIORITY_STYLES = {
  low: "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/60 dark:text-green-300",
  medium:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300",
  high: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300",
}

const STATUS_OPTIONS = [
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "done", label: "Done" },
]

const STATUS_SELECT_CLASSES =
  "h-7 rounded-md border border-input bg-background px-2 text-xs font-medium text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"

/**
 * Summary card for a task showing priority badge, attachments, status, and due date.
 */
const TaskCard = ({
  id,
  title,
  description,
  priority = "medium",
  status,
  dueDate,
  attachments = [],
  summary = null,
  summaryGeneratedAt = null,
}) => {
  const { uploadAttachment, removeAttachment, summarizeTask, updateTaskStatus } =
    useTasks()
  const fileInputRef = useRef(null)

  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [removingId, setRemovingId] = useState(null)
  const [attachmentError, setAttachmentError] = useState(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [statusError, setStatusError] = useState(null)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const {
    isCoolingDown,
    activeError: summaryError,
    handleAiError,
    clearError: clearSummaryError,
  } = useAiCooldown()

  const priorityKey = priority?.toLowerCase()
  const priorityClasses = PRIORITY_STYLES[priorityKey] ?? PRIORITY_STYLES.medium

  const isAtLimit = attachments.length >= MAX_ATTACHMENTS
  const isUploadDisabled = !id || isAtLimit || isUploading
  const inputId = `task-attachment-${id || "unknown"}`

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setAttachmentError(null)

    if (attachments.length >= MAX_ATTACHMENTS) {
      setAttachmentError(`Maximum of ${MAX_ATTACHMENTS} attachments per task reached.`)
      resetFileInput()
      return
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setAttachmentError("Only JPEG, PNG, WebP, and GIF images are allowed.")
      resetFileInput()
      return
    }

    if (file.size === 0 || file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      setAttachmentError("Image must be between 1 byte and 5 MB.")
      resetFileInput()
      return
    }

    setIsUploading(true)
    setUploadProgress(0)
    try {
      await uploadAttachment(id, file, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            )
            setUploadProgress(Math.min(100, Math.max(0, percent)))
          }
        },
      })
    } catch (error) {
      setAttachmentError(
        error instanceof Error && error.message
          ? error.message
          : "Failed to upload image."
      )
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
      resetFileInput()
    }
  }

  const handleRemove = async (attachmentId) => {
    setAttachmentError(null)
    setRemovingId(attachmentId)
    try {
      await removeAttachment(id, attachmentId)
    } catch (error) {
      setAttachmentError(
        error instanceof Error && error.message
          ? error.message
          : "Failed to remove attachment."
      )
    } finally {
      setRemovingId(null)
    }
  }

  const handleSummarize = async () => {
    if (!id || isSummarizing || isCoolingDown) return
    clearSummaryError()
    setIsSummarizing(true)
    try {
      await summarizeTask(id, { force: Boolean(summary) })
    } catch (error) {
      handleAiError(error, "Failed to summarize task.")
    } finally {
      setIsSummarizing(false)
    }
  }

  const handleStatusChange = async (event) => {
    const nextStatus = event.target.value
    if (!id || nextStatus === status || isUpdatingStatus) return
    setStatusError(null)
    setIsUpdatingStatus(true)
    try {
      await updateTaskStatus(id, nextStatus)
    } catch (error) {
      setStatusError(
        error instanceof Error && error.message
          ? error.message
          : "Failed to update task status."
      )
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const formattedSummaryTime = (() => {
    if (!summaryGeneratedAt) return null
    const parsed = new Date(summaryGeneratedAt)
    return Number.isNaN(parsed.getTime()) ? null : parsed.toLocaleString()
  })()

  return (
    <article className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5">
      <div className="min-w-0 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-base font-semibold leading-snug">
            {title}
          </h2>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
              priorityClasses
            )}
          >
            {priority}
          </span>
        </div>

        <p className="break-words text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="space-y-2.5 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Paperclip className="size-3.5" />
              Attachments ({attachments.length}/{MAX_ATTACHMENTS})
            </span>

            <div>
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                aria-label={`Upload image attachment for ${title}`}
                disabled={isUploadDisabled}
                onChange={handleFileChange}
                className="sr-only"
              />
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isUploadDisabled}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-3" />
                {isUploading
                  ? "Uploading..."
                  : isAtLimit
                    ? "Max 5 reached"
                    : "Attach Image"}
              </Button>
            </div>
          </div>

          {isUploading && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Uploading image...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Attachment upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={uploadProgress}
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full bg-primary transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {attachmentError && (
            <p role="alert" className="break-words text-xs text-destructive">
              {attachmentError}
            </p>
          )}

          {attachments.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {attachments.map((attachment) => {
                const safeUrl = attachment.url?.startsWith("https://")
                  ? attachment.url
                  : null
                if (!safeUrl) return null

                const isRemoving = removingId === attachment.id
                const altText = attachment.originalName || "Task image attachment"

                return (
                  <div
                    key={attachment.id}
                    className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-background p-1.5"
                  >
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block overflow-hidden rounded-md bg-muted"
                    >
                      <img
                        src={safeUrl}
                        alt={altText}
                        loading="lazy"
                        className="h-20 w-full object-cover"
                      />
                    </a>
                    <span
                      title={altText}
                      className="truncate text-[11px] text-muted-foreground"
                    >
                      {altText}
                    </span>
                    <Button
                      type="button"
                      variant="destructive"
                      size="xs"
                      disabled={isRemoving || isUploading}
                      onClick={() => handleRemove(attachment.id)}
                      aria-label={`Remove ${altText}`}
                      className="w-full"
                    >
                      <Trash2 className="size-3" />
                      {isRemoving ? "Removing..." : "Remove"}
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {(summary || summaryError) && (
          <div className="space-y-2 border-t border-border pt-3">
            {summaryError && (
              <p
                role="alert"
                className="break-words rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-2 text-xs text-destructive"
              >
                {summaryError}
              </p>
            )}

            {summary && (
              <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <Sparkles className="size-3" />
                    AI Summary
                  </span>
                  {formattedSummaryTime && (
                    <span>Generated {formattedSummaryTime}</span>
                  )}
                </div>
                <p className="whitespace-pre-line break-words text-xs leading-relaxed text-foreground">
                  {summary}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        {statusError && (
          <p role="alert" className="break-words text-xs text-destructive">
            {statusError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <label htmlFor={`task-status-${id || "unknown"}`} className="sr-only">
              Status for {title}
            </label>
            <select
              id={`task-status-${id || "unknown"}`}
              aria-label={`Status for ${title}`}
              value={status}
              disabled={!id || isUpdatingStatus}
              onChange={handleStatusChange}
              className={STATUS_SELECT_CLASSES}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isUpdatingStatus && opt.value === status
                    ? `${opt.label}...`
                    : opt.label}
                </option>
              ))}
            </select>
            <span className="inline-flex items-center gap-1">
              <Calendar className="size-3.5" />
              {dueDate}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!id || isSummarizing || isCoolingDown}
              onClick={handleSummarize}
            >
              <Sparkles className="size-3.5" />
              {isSummarizing
                ? "Summarizing..."
                : summary
                  ? "Refresh summary"
                  : "Summarize"}
            </Button>
            <Button type="button" variant="outline" size="sm">
              View task
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default TaskCard
