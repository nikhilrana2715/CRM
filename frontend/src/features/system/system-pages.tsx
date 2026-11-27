import { AlertTriangle, Compass, Lock } from 'lucide-react'
import { Link, useRouteError } from 'react-router-dom'
import { EmptyState } from '@/components/shared/states'
import { buttonStyles } from '@/components/ui/button'
import { Card } from '@/components/ui/primitives'

const home = (
  <Link to="/" className={buttonStyles({ variant: 'primary' })}>
    Go to home
  </Link>
)

export function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="This page doesn't exist or has moved. Check the address, or head back to home."
        action={home}
      />
    </Card>
  )
}

export function UnauthorizedPage() {
  return (
    <Card>
      <EmptyState
        icon={Lock}
        title="You don't have access to this page"
        description="Your role doesn't include this module. If you need it for your work, ask your CRM Manager or administrator."
        action={home}
      />
    </Card>
  )
}

export function ErrorPage() {
  // Full error details belong in logs, not on screen (roadmap section 12).
  console.error(useRouteError())
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <EmptyState
          icon={AlertTriangle}
          title="Something went wrong"
          description="An unexpected error stopped this page from loading. Reload to try again."
          action={
            <button
              className={buttonStyles({ variant: 'primary' })}
              onClick={() => window.location.assign('/')}
            >
              Reload
            </button>
          }
        />
      </Card>
    </div>
  )
}
