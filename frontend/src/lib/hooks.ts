import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { can, type Permission } from '@/lib/permissions'
import { useSession } from '@/lib/session'
import type { ListParams } from '@/types'

export function useCurrentUser() {
  const userId = useSession((s) => s.userId)
  return useQuery({
    queryKey: ['me', userId],
    queryFn: api.auth.me,
    enabled: !!userId,
    staleTime: Infinity,
  })
}

export function useCan() {
  const { data: user } = useCurrentUser()
  return (permission: Permission) => can(user?.role, permission)
}

export function useMeta() {
  const query = useQuery({ queryKey: ['meta'], queryFn: api.meta, staleTime: 60_000 })
  return useMemo(() => {
    const data = query.data
    const users = data?.users ?? []
    return {
      ready: !!data,
      users,
      teams: data?.teams ?? [],
      master: data?.master ?? {
        leadSources: [],
        industries: [],
        regions: [],
        ticketCategories: [],
      },
      org: data?.org,
      userName: (id: string) => users.find((u) => u.id === id)?.name ?? 'Unassigned',
      /** Users that can own sales records. Inactive users keep their old records but get no new ones. */
      sellerOptions: users
        .filter(
          (u) => u.status === 'Active' && ['sales_executive', 'sales_manager'].includes(u.role),
        )
        .map((u) => ({ value: u.id, label: u.name })),
      supportOptions: users
        .filter((u) => u.status === 'Active' && u.role === 'support_executive')
        .map((u) => ({ value: u.id, label: u.name })),
    }
  }, [query.data])
}

/** Every write invalidates all cached queries: simple, and fine at this scale. */
export function useApiMutation<V, R>(
  fn: (vars: V) => Promise<R>,
  options: { success?: string | ((result: R) => string); onSuccess?: (result: R) => void } = {},
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (result) => {
      queryClient.invalidateQueries()
      if (options.success) {
        toast.success(
          typeof options.success === 'function' ? options.success(result) : options.success,
        )
      }
      options.onSuccess?.(result)
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : 'Something went wrong. Please try again.',
      )
    },
  })
}

export function useDebounced<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** Table state kept in the URL, so that filters survive reload and Back from a record. */
export function useListState(
  defaults: { sortBy?: string; sortDir?: 'asc' | 'desc'; pageSize?: number } = {},
) {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const q = useDebounced(search)

  const update = (changes: Record<string, string | undefined>, resetPage = true) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        Object.entries(changes).forEach(([k, v]) => {
          if (!v || v === 'all') next.delete(k)
          else next.set(k, v)
        })
        if (resetPage) next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    if ((params.get('q') ?? '') !== q) update({ q })
    // Only the debounced text should drive this write.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const sortBy = params.get('sort') ?? defaults.sortBy
  const sortDir = (params.get('dir') as 'asc' | 'desc' | null) ?? defaults.sortDir ?? 'asc'

  const listParams = (filterKeys: string[]): ListParams => ({
    page: Number(params.get('page')) || 1,
    pageSize: Number(params.get('size')) || defaults.pageSize || 10,
    sortBy,
    sortDir,
    q: params.get('q') ?? undefined,
    filters: Object.fromEntries(filterKeys.map((k) => [k, params.get(k) ?? undefined])),
  })

  return {
    search,
    setSearch,
    sortBy,
    sortDir,
    listParams,
    filter: (key: string) => params.get(key) ?? 'all',
    setFilter: (key: string, value: string) => update({ [key]: value }),
    clearFilters: (keys: string[]) => {
      setSearch('')
      update(Object.fromEntries([...keys, 'q'].map((k) => [k, undefined])))
    },
    hasFilters: (keys: string[]) => [...keys, 'q'].some((k) => params.has(k)),
    setPage: (page: number) => update({ page: page > 1 ? String(page) : undefined }, false),
    setPageSize: (size: number) => update({ size: String(size) }),
    toggleSort: (key: string) => {
      const dir = sortBy === key && sortDir === 'asc' ? 'desc' : 'asc'
      update({ sort: key, dir })
    },
  }
}
