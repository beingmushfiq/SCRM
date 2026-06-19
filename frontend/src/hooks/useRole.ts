import { useAuth } from '@/hooks/useAuth'

export function useRole() {
  const { hasRole } = useAuth()

  const isAdmin = hasRole(['admin'])
  const isAgent = hasRole(['agent'])
  const isTelesales = hasRole(['telesales'])
  const isFulfillment = hasRole(['fulfillment'])

  const canAccess = (requiredRoles: string[]): boolean => {
    return hasRole(requiredRoles)
  }

  return {
    isAdmin,
    isAgent,
    isTelesales,
    isFulfillment,
    canAccess,
  }
}
