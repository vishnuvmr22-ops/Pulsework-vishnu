const BANNER_STYLES = {
  info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200",
  warning:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  success:
    "border-green-200 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/60 dark:text-green-200",
}

/**
 * Full-width top system banner displaying environment status or a custom message.
 */
const SystemBanner = ({ message, type = "info" }) => {
  const appName = import.meta.env.VITE_APP_NAME || "PulseWorks AI"
  const appEnv = import.meta.env.VITE_APP_ENV || "development"
  const displayMessage = message ?? `${appName} | ${appEnv}`
  const variantClasses = BANNER_STYLES[type] ?? BANNER_STYLES.info

  return (
    <div
      role="status"
      className={`w-full border-b px-4 py-2 text-center text-sm font-medium ${variantClasses}`}
    >
      {displayMessage}
    </div>
  )
}

export default SystemBanner
