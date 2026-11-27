import { AlertTriangle, Lock, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/primitives'
import { ApiError } from '@/lib/api'
import { initials, cn } from '@/lib/utils'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="mb-2 flex size-12 items-center justify-center rounded-card bg-surface-muted text-ink-soft">
        <Icon className="size-6" aria-hidden />
      </div>
      <h3 className="text-md font-semibold text-ink">{title}</h3>
      <p className="max-w-sm text-base text-ink-soft">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Error and permission-denied states for a failed query, with a retry when one can help. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const apiError = error instanceof ApiError ? error : null
  if (apiError?.code === 'FORBIDDEN') {
    return <EmptyState icon={Lock} title="You don't have access" description={apiError.message} />
  }
  if (apiError?.code === 'NOT_FOUND') {
    return <EmptyState icon={AlertTriangle} title="Not found" description={apiError.message} />
  }
  return (
    <EmptyState
      icon={AlertTriangle}
      title="Something went wrong"
      description={
        apiError?.message ?? 'We could not load this. Check your connection and try again.'
      }
      action={onRetry && <Button onClick={onRetry}>Try again</Button>}
    />
  )
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-card" />
    </div>
  )
}

export function UserAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-tint font-semibold text-primary-ink',
        size === 'sm' ? 'size-6 text-xs' : 'size-8 text-sm',
      )}
    >
      {initials(name)}
    </span>
  )
}

export function UserName({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <UserAvatar name={name} size="sm" />
      {name}
    </span>
  )
}
