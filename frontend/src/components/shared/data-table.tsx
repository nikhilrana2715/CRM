import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Columns3, Search, X } from 'lucide-react'
import { DropdownMenu as Menu } from 'radix-ui'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/primitives'
import { Select, type Option } from '@/components/ui/select'
import type { useListState } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { Paged } from '@/types'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  sortable?: boolean
  align?: 'left' | 'right'
  /** Off by default in the column menu. */
  hiddenByDefault?: boolean
  /** Column cannot be hidden. */
  fixed?: boolean
}

type ListState = ReturnType<typeof useListState>

export interface FilterDef {
  key: string
  label: string
  options: Option[]
}

export function FilterBar({
  state,
  filters,
  searchLabel,
  children,
}: {
  state: ListState
  filters: FilterDef[]
  searchLabel: string
  children?: ReactNode
}) {
  const keys = filters.map((f) => f.key)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft"
          aria-hidden
        />
        <Input
          type="search"
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={state.search}
          onChange={(e) => state.setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      {filters.map((f) => (
        <Select
          key={f.key}
          label={f.label}
          className="w-auto min-w-36"
          value={state.filter(f.key)}
          onChange={(v) => state.setFilter(f.key, v)}
          options={[{ value: 'all', label: `${f.label}: All` }, ...f.options]}
        />
      ))}
      {state.hasFilters(keys) && (
        <Button variant="ghost" onClick={() => state.clearFilters(keys)}>
          <X aria-hidden />
          Clear
        </Button>
      )}
      {children && <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function DataTable<T extends { id: string }>({
  columns,
  query,
  state,
  rowHref,
  onRowClick,
  caption,
  empty,
}: {
  columns: Column<T>[]
  query: { data?: Paged<T>; isLoading: boolean; error: unknown; refetch: () => void }
  state: ListState
  rowHref?: (row: T) => string
  onRowClick?: (row: T) => void
  caption: string
  empty: ReactNode
}) {
  const navigate = useNavigate()
  const [hidden, setHidden] = useState(
    () => new Set(columns.filter((c) => c.hiddenByDefault).map((c) => c.key)),
  )
  const visible = columns.filter((c) => !hidden.has(c.key))
  const meta = query.data?.meta

  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />

  const open = (row: T) => {
    if (rowHref) navigate(rowHref(row))
    else onRowClick?.(row)
  }
  const clickable = !!(rowHref || onRowClick)

  return (
    <div>
      <div className="flex justify-end border-b border-line px-4 py-2">
        <Menu.Root>
          <Menu.Trigger asChild>
            <Button variant="ghost" size="sm">
              <Columns3 aria-hidden />
              Columns
            </Button>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              align="end"
              sideOffset={4}
              className="anim-pop z-50 min-w-44 rounded-control border border-line bg-surface p-1 shadow-float"
            >
              {columns
                .filter((c) => !c.fixed)
                .map((c) => (
                  <Menu.CheckboxItem
                    key={c.key}
                    checked={!hidden.has(c.key)}
                    onSelect={(e) => e.preventDefault()}
                    onCheckedChange={(on) =>
                      setHidden((prev) => {
                        const next = new Set(prev)
                        if (on) next.delete(c.key)
                        else next.add(c.key)
                        return next
                      })
                    }
                    className="relative cursor-pointer rounded-chip py-2 pr-3 pl-8 text-base outline-none data-[highlighted]:bg-primary-tint"
                  >
                    <Menu.ItemIndicator className="absolute left-2 font-semibold text-primary-ink">
                      ✓
                    </Menu.ItemIndicator>
                    {c.header}
                  </Menu.CheckboxItem>
                ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line">
              {visible.map((c) => {
                const active = state.sortBy === c.key
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={
                      active ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                    className={cn(
                      'px-4 py-2 text-sm font-medium whitespace-nowrap text-ink-soft',
                      c.align === 'right' && 'text-right',
                    )}
                  >
                    {c.sortable ? (
                      <button
                        className="inline-flex items-center gap-1 rounded-chip hover:text-ink"
                        onClick={() => state.toggleSort(c.key)}
                      >
                        {c.header}
                        {active &&
                          (state.sortDir === 'asc' ? (
                            <ArrowUp className="size-3" aria-hidden />
                          ) : (
                            <ArrowDown className="size-3" aria-hidden />
                          ))}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {query.isLoading &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  {visible.map((c) => (
                    <td key={c.key} className="px-4 py-3">
                      <Skeleton className="h-4 w-full max-w-32" />
                    </td>
                  ))}
                </tr>
              ))}
            {query.data?.data.map((row) => (
              <tr
                key={row.id}
                onClick={clickable ? () => open(row) : undefined}
                className={cn(
                  'border-b border-line last:border-0',
                  clickable && 'cursor-pointer hover:bg-surface-muted',
                )}
              >
                {visible.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      'px-4 py-3 align-middle',
                      c.align === 'right' && 'tnum text-right',
                    )}
                  >
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta?.total === 0 && empty}

      {meta && meta.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2">
          <p className="tnum text-sm text-ink-soft" aria-live="polite">
            {(meta.page - 1) * meta.pageSize + 1}–{Math.min(meta.page * meta.pageSize, meta.total)}{' '}
            of {meta.total}
          </p>
          <div className="flex items-center gap-2">
            <Select
              size="sm"
              label="Rows per page"
              className="w-28"
              value={String(meta.pageSize)}
              onChange={(v) => state.setPageSize(Number(v))}
              options={[10, 25, 50].map((n) => ({ value: String(n), label: `${n} rows` }))}
            />
            <Button
              size="icon-sm"
              aria-label="Previous page"
              disabled={meta.page <= 1}
              onClick={() => state.setPage(meta.page - 1)}
            >
              <ChevronLeft aria-hidden />
            </Button>
            <span className="tnum text-sm text-ink-soft">
              {meta.page} / {meta.totalPages}
            </span>
            <Button
              size="icon-sm"
              aria-label="Next page"
              disabled={meta.page >= meta.totalPages}
              onClick={() => state.setPage(meta.page + 1)}
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
