import { create } from 'zustand'
import type { User } from '@/types'
import { post } from '@/lib/api'
import type { ApiResponse } from '@/types'

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  setUser: (user: User) => void
  setLoading: (loading: boolean) => void
}

function loadInitialAuthState(): { user: User | null; token: string | null; isAuthenticated: boolean } {
  const token = localStorage.getItem('token')
  const userStr = localStorage.getItem('user')
  if (token && userStr) {
    try {
      const user = JSON.parse(userStr) as User
      return { user, token, isAuthenticated: true }
    } catch {
      return { user: null, token: null, isAuthenticated: false }
    }
  }
  return { user: null, token: null, isAuthenticated: false }
}

const initial = loadInitialAuthState()

export const useAuthStore = create<AuthState>((set) => ({
  user: initial.user,
  token: initial.token,
  isAuthenticated: initial.isAuthenticated,
  isLoading: false,

  login: async (email: string, password: string) => {
    set({ isLoading: true })
    try {
      const response = await post<ApiResponse<{ user: User; token: string }>>('/auth/login', {
        email,
        password,
      })
      const { user, token } = response.data.data
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      set({ user, token, isAuthenticated: true, isLoading: false })
    } catch (error) {
      set({ isLoading: false })
      throw error
    }
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ user: null, token: null, isAuthenticated: false, isLoading: false })
  },

  setUser: (user: User) => {
    localStorage.setItem('user', JSON.stringify(user))
    set({ user })
  },

  setLoading: (isLoading: boolean) => {
    set({ isLoading })
  },
}))
