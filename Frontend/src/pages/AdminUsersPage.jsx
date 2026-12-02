import axios from "axios"
import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/context/AuthContext"
import { deleteUser, getUsers, updateUserRole } from "@/services/usersService"

const SELECT_CLASSES =
  "h-8 min-w-28 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 dark:bg-input/30 dark:disabled:bg-input/80"

/**
 * Admin user management page to list users, update roles, and remove accounts.
 */
const AdminUsersPage = () => {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [attempt, setAttempt] = useState(0)

  const refreshUsers = useCallback(() => {
    setIsLoading(true)
    setLoadError(null)
    setAttempt((prev) => prev + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let isCurrent = true

    getUsers({ signal: controller.signal })
      .then((loaded) => {
        if (!isCurrent) return
        setUsers(loaded)
        setLoadError(null)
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
        setLoadError(
          err instanceof Error && err.message
            ? err.message
            : "Failed to load users."
        )
        setIsLoading(false)
      })

    return () => {
      isCurrent = false
      controller.abort()
    }
  }, [attempt])

  const handleRoleChange = async (targetUser, nextRole) => {
    if (nextRole === targetUser.role) return
    setActionError(null)
    setUpdatingId(targetUser.id)
    try {
      const updated = await updateUserRole(targetUser.id, nextRole)
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to update user role."
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDeleteUser = async (targetUser) => {
    const confirmed = window.confirm(
      `Delete user "${targetUser.name}" (${targetUser.email}) and all of their tasks?`
    )
    if (!confirmed) return

    setActionError(null)
    setDeletingId(targetUser.id)
    try {
      await deleteUser(targetUser.id)
      setUsers((prev) => prev.filter((item) => item.id !== targetUser.id))
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to delete user."
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Manage workspace members, administrator roles, and accounts.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoading}
          onClick={refreshUsers}
        >
          {isLoading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>{actionError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActionError(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      {isLoading ? (
        <section
          role="status"
          className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground"
        >
          Loading users...
        </section>
      ) : loadError ? (
        <section
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>{loadError}</span>
          <Button type="button" variant="outline" size="sm" onClick={refreshUsers}>
            Retry
          </Button>
        </section>
      ) : (
        <section
          aria-label="Workspace users table"
          className="rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5"
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((item) => {
                const isSelf = item.id === currentUser?.id
                const isUpdating = updatingId === item.id
                const isDeleting = deletingId === item.id
                const isRowDisabled = isSelf || isUpdating || isDeleting

                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.name}
                      {isSelf && (
                        <span className="ml-2 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          You
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.email}
                    </TableCell>
                    <TableCell>
                      <select
                        aria-label={`Role for ${item.name}`}
                        value={item.role}
                        disabled={isRowDisabled}
                        title={
                          isSelf
                            ? "You cannot change your own role"
                            : undefined
                        }
                        onChange={(e) => handleRoleChange(item, e.target.value)}
                        className={SELECT_CLASSES}
                      >
                        <option value="member">member</option>
                        <option value="admin">admin</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isRowDisabled}
                        title={
                          isSelf
                            ? "You cannot delete your own account"
                            : undefined
                        }
                        onClick={() => handleDeleteUser(item)}
                      >
                        {isDeleting ? "Deleting..." : "Delete"}
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  )
}

export default AdminUsersPage
