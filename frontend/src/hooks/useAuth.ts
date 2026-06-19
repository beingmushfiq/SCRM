import { useAuthStore } from '@/stores/authStore'

export function useAuth() {
  const { user, token, isLoading, login, logout } = useAuthStore()

  const isAuthenticated = !!token && !!user

  const hasRole = (roles: string[]): boolean => {
    if (!user) return false
    return roles.includes(user.role)
  }

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    login,
    logout,
    hasRole,
  }
}
