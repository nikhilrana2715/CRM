import { Check, ChevronDown } from 'lucide-react'
import { Select as S } from 'radix-ui'
import { cn } from '@/lib/utils'

export interface Option {
  value: string
  label: string
}

export function Select({
  value,
  onChange,
  options,
  placeholder = 'Select',
  label,
  id,
  invalid,
  disabled,
  size = 'md',
  className,
}: {
  value: string | undefined
  onChange: (value: string) => void
  options: Option[]
  placeholder?: string
  /** Accessible name, needed when no visible <label> points at this control. */
  label?: string
  id?: string
  invalid?: boolean
  disabled?: boolean
  size?: 'sm' | 'md'
  className?: string
}) {
  return (
    <S.Root value={value ?? ''} onValueChange={onChange} disabled={disabled}>
      <S.Trigger
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-control border border-line-strong bg-surface text-left text-ink hover:border-ink-soft disabled:cursor-not-allowed disabled:bg-surface-muted aria-invalid:border-danger-strong data-[placeholder]:text-ink-soft',
          size === 'sm' ? 'h-8 px-2 text-sm' : 'h-10 px-3 text-base',
          className,
        )}
      >
        <span className="truncate">
          <S.Value placeholder={placeholder} />
        </span>
        <S.Icon>
          <ChevronDown className="size-4 text-ink-soft" aria-hidden />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={4}
          className="anim-pop z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-control border border-line bg-surface shadow-float"
        >
          <S.Viewport className="p-1">
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                className="relative flex cursor-pointer items-center rounded-chip py-2 pr-3 pl-8 text-base outline-none select-none data-[highlighted]:bg-primary-tint"
              >
                <S.ItemIndicator className="absolute left-2">
                  <Check className="size-4 text-primary-ink" aria-hidden />
                </S.ItemIndicator>
                <S.ItemText>{o.label}</S.ItemText>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  )
}
