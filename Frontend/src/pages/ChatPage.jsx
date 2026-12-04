import { useEffect, useRef, useState } from "react"
import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/AuthContext"
import { useSocket } from "@/context/SocketContext"
import { cn } from "@/lib/utils"

const MAX_MESSAGE_LENGTH = 500

const formatTime = (isoDate) => {
  if (!isoDate) return ""
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return ""
  return parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

/**
 * Shared workspace real-time chat page with persisted message history and role badges.
 */
const ChatPage = () => {
  const { user } = useAuth()
  const {
    isConnected,
    socketError,
    messages,
    hasMoreMessages,
    isLoadingMessages,
    loadMoreMessages,
    sendMessage,
  } = useSocket()

  const [draft, setDraft] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState(null)
  const [loadError, setLoadError] = useState(null)

  const bottomRef = useRef(null)
  const lastMessageIdRef = useRef(null)

  useEffect(() => {
    const latestId = messages.length > 0 ? messages[messages.length - 1].id : null
    if (latestId && latestId !== lastMessageIdRef.current) {
      lastMessageIdRef.current = latestId
      bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages])

  const handleSend = async (event) => {
    event.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed || isSending) return

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setSendError(`Message must be at most ${MAX_MESSAGE_LENGTH} characters.`)
      return
    }

    setSendError(null)
    setIsSending(true)
    try {
      await sendMessage(trimmed)
      setDraft("")
    } catch (err) {
      setSendError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to send message."
      )
    } finally {
      setIsSending(false)
    }
  }

  const handleLoadMore = async () => {
    setLoadError(null)
    try {
      await loadMoreMessages()
    } catch (err) {
      setLoadError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to load older messages."
      )
    }
  }

  const remainingChars = MAX_MESSAGE_LENGTH - draft.length
  const isNearLimit = remainingChars <= 50

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Workspace Chat</h1>
          <p className="text-sm text-muted-foreground">
            Real-time team messaging and workspace updates.
          </p>
        </div>

        <span
          role="status"
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
            isConnected
              ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/60 dark:text-green-300"
              : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
          )}
        >
          <span
            className={cn(
              "size-2 rounded-full",
              isConnected ? "bg-green-500" : "bg-amber-500"
            )}
          />
          {isConnected ? "Connected" : "Reconnecting..."}
        </span>
      </div>

      {(socketError || loadError) && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {loadError || socketError}
        </div>
      )}

      <section
        aria-label="Workspace chat messages"
        className="flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs"
      >
        <div className="h-[55vh] min-h-72 max-h-[560px] space-y-3 overflow-y-auto p-3 sm:p-4">
          {hasMoreMessages && (
            <div className="flex justify-center pb-1">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isLoadingMessages}
                onClick={handleLoadMore}
              >
                {isLoadingMessages ? "Loading..." : "Load older messages"}
              </Button>
            </div>
          )}

          {isLoadingMessages && messages.length === 0 ? (
            <p
              role="status"
              className="py-12 text-center text-sm text-muted-foreground"
            >
              Loading chat history...
            </p>
          ) : messages.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No messages yet. Start the conversation below.
            </p>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.sender === user?.id
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-1",
                    isOwn ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground",
                      isOwn && "flex-row-reverse"
                    )}
                  >
                    <span className="font-medium text-foreground">
                      {isOwn ? "You" : msg.senderName}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-medium capitalize",
                        msg.senderRole === "admin"
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-border bg-muted text-muted-foreground"
                      )}
                    >
                      {msg.senderRole}
                    </span>
                    <span className="text-[11px]">
                      {formatTime(msg.createdAt)}
                    </span>
                  </div>

                  <div
                    className={cn(
                      "max-w-[85%] rounded-xl px-3.5 py-2 text-sm leading-relaxed break-words sm:max-w-[70%]",
                      isOwn
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-background text-foreground"
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  </div>
                </div>
              )
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="space-y-2 border-t border-border bg-muted/30 p-3 sm:p-4"
        >
          {sendError && (
            <p
              role="alert"
              className="break-words rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive"
            >
              {sendError}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              type="text"
              value={draft}
              maxLength={MAX_MESSAGE_LENGTH}
              onChange={(e) => {
                setDraft(e.target.value)
                if (sendError) setSendError(null)
              }}
              placeholder={
                isConnected
                  ? "Type a message to your workspace..."
                  : "Waiting for connection..."
              }
              aria-label="Chat message"
              disabled={!isConnected || isSending}
              className="flex-1 bg-background"
            />
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isNearLimit ? "font-medium text-destructive" : "text-muted-foreground"
                )}
              >
                {draft.length}/{MAX_MESSAGE_LENGTH}
              </span>
              <Button
                type="submit"
                size="sm"
                disabled={!isConnected || isSending || !draft.trim()}
              >
                <Send className="size-3.5" />
                {isSending ? "Sending..." : "Send"}
              </Button>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ChatPage
