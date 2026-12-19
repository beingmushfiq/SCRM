import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { toast } from 'sonner'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { CommandPalette } from '@/components/shared/CommandPalette'
import { useUiStore } from '@/stores/uiStore'
import { useAuthStore } from '@/stores/authStore'
import { useNotificationStore } from '@/stores/notificationStore'
import { getEcho } from '@/lib/echo'
import { cn } from '@/lib/utils'
import type { Notification } from '@/types'

export function AppLayout() {
  const { sidebarCollapsed, isMobile, setMobile, toggleSidebar } = useUiStore()
  const user = useAuthStore((s) => s.user)
  const addNotification = useNotificationStore((s) => s.addNotification)

  useEffect(() => {
    const checkMobile = () => {
      setMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [setMobile])

  useEffect(() => {
    const echo = getEcho()
    if (!echo || !user?.id) return

    const channel = echo.private(`users.${user.id}`)
    channel.listen('.notification.created', (payload: Notification) => {
      addNotification(payload)
      toast.info(payload.title, { description: payload.message })
    })

    return () => {
      echo.leave(`users.${user.id}`)
    }
  }, [user?.id, addNotification])

  return (
    <div className="relative min-h-screen bg-background">
      {/* Sidebar */}
      <CommandPalette />
      <Sidebar />

      {/* Mobile overlay */}
      {isMobile && !sidebarCollapsed && (
        <div
          className="fixed inset-0 z-30 bg-black/50"
          onClick={toggleSidebar}
        />
      )}

      {/* Main content area */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-300',
          isMobile ? 'ml-0' : sidebarCollapsed ? 'ml-16' : 'ml-64',
        )}
      >
        <Header />
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
