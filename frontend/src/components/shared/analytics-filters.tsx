import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import type { AnalyticsFilters } from '@/lib/api'
import { useMeta } from '@/lib/hooks'
import { daysFromNow, toDateInput } from '@/lib/utils'
import { LEAD_STATUSES } from '@/types'

const PRESETS = [
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '180', label: 'Last 6 months' },
  { value: 'custom', label: 'Custom range' },
]

export function useAnalyticsFilters() {
  const [preset, setPreset] = useState('90')
  const [customFrom, setCustomFrom] = useState(toDateInput(daysFromNow(-30)))
  const [customTo, setCustomTo] = useState(toDateInput(daysFromNow(0)))
  const [rest, setRest] = useState<
    Pick<AnalyticsFilters, 'teamId' | 'ownerId' | 'source' | 'status'>
  >({})

  const filters: AnalyticsFilters = useMemo(() => {
    const base =
      preset === 'custom'
        ? { from: customFrom, to: customTo }
        : { from: toDateInput(daysFromNow(-Number(preset))), to: toDateInput(daysFromNow(0)) }
    return { ...base, ...rest }
  }, [preset, customFrom, customTo, rest])

  return {
    preset,
    setPreset,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
    rest,
    setRest,
    filters,
  }
}

/** Date range, team, owner, source and status: the filter row from roadmap section 4.1. */
export function AnalyticsFilterBar({
  state,
  show = ['team', 'owner', 'source', 'status'],
}: {
  state: ReturnType<typeof useAnalyticsFilters>
  show?: ('team' | 'owner' | 'source' | 'status')[]
}) {
  const meta = useMeta()
  const { preset, setPreset, customFrom, setCustomFrom, customTo, setCustomTo, rest, setRest } =
    state
  const set = (key: keyof typeof rest) => (value: string) =>
    setRest((prev) => ({ ...prev, [key]: value === 'all' ? undefined : value }))

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        label="Date range"
        className="w-40"
        value={preset}
        onChange={setPreset}
        options={PRESETS}
      />
      {preset === 'custom' && (
        <>
          <Input
            type="date"
            aria-label="From date"
            className="w-40"
            value={customFrom}
            max={customTo}
            onChange={(e) => setCustomFrom(e.target.value)}
          />
          <Input
            type="date"
            aria-label="To date"
            className="w-40"
            value={customTo}
            min={customFrom}
            onChange={(e) => setCustomTo(e.target.value)}
          />
        </>
      )}
      {show.includes('team') && (
        <Select
          label="Team"
          className="w-auto min-w-36"
          value={rest.teamId ?? 'all'}
          onChange={set('teamId')}
          options={[
            { value: 'all', label: 'All teams' },
            ...meta.teams
              .filter((t) => t.name !== 'Support')
              .map((t) => ({ value: t.id, label: t.name })),
          ]}
        />
      )}
      {show.includes('owner') && (
        <Select
          label="Sales owner"
          className="w-auto min-w-36"
          value={rest.ownerId ?? 'all'}
          onChange={set('ownerId')}
          options={[{ value: 'all', label: 'All owners' }, ...meta.sellerOptions]}
        />
      )}
      {show.includes('source') && (
        <Select
          label="Lead source"
          className="w-auto min-w-36"
          value={rest.source ?? 'all'}
          onChange={set('source')}
          options={[
            { value: 'all', label: 'All sources' },
            ...meta.master.leadSources.map((s) => ({ value: s, label: s })),
          ]}
        />
      )}
      {show.includes('status') && (
        <Select
          label="Lead status"
          className="w-auto min-w-36"
          value={rest.status ?? 'all'}
          onChange={set('status')}
          options={[
            { value: 'all', label: 'All statuses' },
            ...LEAD_STATUSES.map((s) => ({ value: s, label: s })),
          ]}
        />
      )}
    </div>
  )
}
