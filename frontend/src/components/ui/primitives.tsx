import { cva, type VariantProps } from 'class-variance-authority'
import { Tabs as T, Tooltip as Tip } from 'radix-ui'
import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-card border border-line bg-surface shadow-card', className)}
      {...props}
    />
  )
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-6 pt-4', className)}>
      <div className="min-w-0">
        <h2 className="text-md font-semibold text-ink">{title}</h2>
        {description && <p className="text-sm text-ink-soft">{description}</p>}
      </div>
      {action}
    </div>
  )
}

const badgeStyles = cva(
  'inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3',
  {
    variants: {
      tone: {
        neutral: 'bg-surface-muted text-ink-soft',
        primary: 'bg-primary-tint text-primary-ink',
        teal: 'bg-teal-tint text-teal-ink',
        blue: 'bg-blue-tint text-blue-ink',
        warm: 'bg-warm-tint text-warm-ink',
        success: 'bg-success-tint text-success-ink',
        warning: 'bg-warning-tint text-warning-ink',
        danger: 'bg-danger-tint text-danger-ink',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
)

export type BadgeTone = NonNullable<VariantProps<typeof badgeStyles>['tone']>

export function Badge({
  tone,
  className,
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: ReactNode
}) {
  return <span className={cn(badgeStyles({ tone }), className)}>{children}</span>
}

export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <Tip.Root delayDuration={150}>
      <Tip.Trigger asChild>{children}</Tip.Trigger>
      <Tip.Portal>
        <Tip.Content
          sideOffset={4}
          className="anim-pop z-50 max-w-64 rounded-chip bg-ink px-2 py-1 text-xs text-surface shadow-float"
        >
          {content}
        </Tip.Content>
      </Tip.Portal>
    </Tip.Root>
  )
}

export const TooltipProvider = Tip.Provider

export function Tabs({
  value,
  onChange,
  tabs,
  className,
}: {
  value: string
  onChange: (value: string) => void
  tabs: { value: string; label: string; content: ReactNode }[]
  className?: string
}) {
  return (
    <T.Root value={value} onValueChange={onChange} className={className}>
      <T.List aria-label="Sections" className="flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((tab) => (
          <T.Trigger
            key={tab.value}
            value={tab.value}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-base font-medium whitespace-nowrap text-ink-soft hover:text-ink data-[state=active]:border-primary-hover data-[state=active]:text-ink"
          >
            {tab.label}
          </T.Trigger>
        ))}
      </T.List>
      {tabs.map((tab) => (
        <T.Content key={tab.value} value={tab.value} className="pt-4">
          {tab.content}
        </T.Content>
      ))}
    </T.Root>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('animate-pulse rounded-chip bg-surface-muted', className)} />
  )
}
