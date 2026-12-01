import { useState } from "react"
import SystemBanner from "@/components/SystemBanner"
import { Button } from "@/components/ui/button"
import { useTasks } from "@/context/TasksContext"
import { env } from "@/lib/env"

const BANNER_TYPES = [
  { value: "info", label: "Info" },
  { value: "warning", label: "Warning" },
  { value: "success", label: "Success" },
]

/**
 * Workspace settings page showing safe runtime configuration, banner preview, and demo reset.
 */
const SettingsPage = () => {
  const { tasks, isLoading, refreshTasks } = useTasks()
  const [bannerType, setBannerType] = useState("info")
  const [wasRefreshed, setWasRefreshed] = useState(false)

  const handleRefreshTasks = () => {
    refreshTasks()
    setWasRefreshed(true)
  }

  const workspaceDetails = [
    { label: "Application Name", value: env.appName },
    { label: "Environment", value: env.appEnv },
    { label: "Backend API Base URL", value: env.apiUrl },
    { label: "External API Base URL", value: env.externalApiUrl },
  ]

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Inspect public workspace environment details and preview UI controls.
        </p>
      </div>

      <section
        aria-label="Workspace runtime configuration"
        className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
      >
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Workspace Information</h2>
          <p className="text-sm text-muted-foreground">
            Read-only public runtime values validated from environment configuration.
          </p>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {workspaceDetails.map(({ label, value }) => (
            <div
              key={label}
              className="rounded-lg border border-border bg-background p-3"
            >
              <dt className="text-xs font-medium text-muted-foreground">
                {label}
              </dt>
              <dd className="mt-1 break-all text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        aria-label="System banner preview"
        className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">System Banner Preview</h2>
            <p className="text-sm text-muted-foreground">
              Select a banner variant to preview how system status notices appear.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {BANNER_TYPES.map(({ value, label }) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={bannerType === value ? "default" : "outline"}
                onClick={() => setBannerType(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border">
          <SystemBanner
            type={bannerType}
            message={`${env.appName} | ${env.appEnv} (${bannerType} preview)`}
          />
        </div>
      </section>

      <section
        aria-label="Workspace data controls"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xs"
      >
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Workspace Task Sync</h2>
          <p className="text-sm text-muted-foreground">
            Currently tracking {tasks.length} task{tasks.length === 1 ? "" : "s"}.
            {wasRefreshed ? " Tasks synced with backend." : ""}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoading}
          onClick={handleRefreshTasks}
        >
          {isLoading ? "Syncing..." : "Refresh Tasks"}
        </Button>
      </section>
    </div>
  )
}

export default SettingsPage
