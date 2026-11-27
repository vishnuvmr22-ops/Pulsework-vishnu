import { Link } from "react-router-dom"
import { buttonVariants } from "@/components/ui/button"

/**
 * Fallback 404 page for unmatched workspace routes.
 */
const NotFoundPage = () => {
  return (
    <section className="flex min-h-[50vh] flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center text-card-foreground shadow-xs">
      <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
        404
      </span>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The workspace route you requested does not exist.
        </p>
      </div>
      <Link to="/tasks" className={buttonVariants({ size: "sm" })}>
        Back to Tasks
      </Link>
    </section>
  )
}

export default NotFoundPage
