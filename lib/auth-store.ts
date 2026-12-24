'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ApiError, apiFetch, clearCsrfToken, configureAuthRefresh, setCsrfToken } from '@/lib/api'
import type { AuthResponse, Right, UserSummary } from '@/types'

const COOKIE_SESSION_TOKEN = 'cookie-session'

type AuthState = {
  accessToken: string | null
  refreshToken: string | null
  user: UserSummary | null
  hasHydrated: boolean
  setAuth: (auth: AuthResponse) => void
  setUser: (user: UserSummary) => void
  clearAuth: () => void
  bootstrapSession: () => Promise<void>
  setHasHydrated: (value: boolean) => void
}

function writeSessionMarker(active: boolean) {
  if (typeof document === 'undefined') return
  document.cookie = active
    ? 'ironman_session=1; path=/; max-age=1209600; SameSite=Lax'
    : 'ironman_session=; path=/; max-age=0; SameSite=Lax'
}

function setSessionUser(set: (state: Partial<AuthState>) => void, user: UserSummary) {
  writeSessionMarker(true)
  set({
    accessToken: COOKIE_SESSION_TOKEN,
    refreshToken: null,
    user,
    hasHydrated: true
  })
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      hasHydrated: false,
      setAuth: (auth) => {
        setCsrfToken(auth.csrfToken)
        setSessionUser(set, auth.user)
      },
      setUser: (user) => setSessionUser(set, user),
      clearAuth: () => {
        clearCsrfToken()
        writeSessionMarker(false)
        set({ accessToken: null, refreshToken: null, user: null, hasHydrated: true })
      },
      bootstrapSession: async () => {
        try {
          const user = await apiFetch<UserSummary>('/users/me')
          setSessionUser(set, user)
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            get().clearAuth()
          } else {
            // No internet, or the server is just starting. Nobody is signed out because of that.
            set((state) => ({ accessToken: state.user ? COOKIE_SESSION_TOKEN : null, hasHydrated: true }))
          }
        }
      },
      setHasHydrated: (value) => set({ hasHydrated: value })
    }),
    {
      name: 'ironman-auth',
      partialize: (state) => ({ user: state.user }),
      merge: (persisted, current) => ({
        ...current,
        user: persisted && typeof persisted === 'object'
          ? (persisted as Partial<AuthState>).user ?? null
          : null
      }),
      onRehydrateStorage: () => (state) => {
        if (typeof window === 'undefined') {
          state?.setHasHydrated(true)
          return
        }
        window.queueMicrotask(() => {
          void state?.bootstrapSession()
        })
      }
    }
  )
)

configureAuthRefresh({
  onRefreshed: (auth) => useAuthStore.getState().setAuth(auth),
  // RequireAuth sends the person to the sign-in page. A public page stays open.
  onAuthLost: () => useAuthStore.getState().clearAuth()
})

/** For what a page shows. The backend checks the right again with every request. */
export function useRight(right: Right) {
  return useAuthStore((state) => Boolean(state.user?.rights?.includes(right)))
}
