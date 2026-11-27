import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Demo session: stores only the mock user id, in sessionStorage. This is not real auth.
 * With the real backend, use an HttpOnly cookie session (roadmap section 11) and drop `persist`.
 */
interface SessionState {
  userId: string | null
  setUser: (id: string | null) => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      setUser: (userId) => set({ userId }),
    }),
    { name: 'crm-demo-session', storage: createJSONStorage(() => sessionStorage) },
  ),
)
