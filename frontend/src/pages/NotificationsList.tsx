import { useState, useEffect, useCallback } from 'react'
import {
  BellOff,
  CheckCheck,
  ShoppingCart,
  User,
  AlertTriangle,
  Info,
  CheckCircle,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { get, put } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Notification, NotificationStatus } from '@/types'

/* eslint-disable react-hooks/set-state-in-effect */

function getTimeAgo(dateString: string): string {
  const now = new Date()
  const date = new Date(dateString)
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function getNotificationIcon(title: string, message: string) {
  const combined = `${title} ${message}`.toLowerCase()
  if (combined.includes('order')) return { icon: ShoppingCart, color: 'text-blue-600 bg-blue-50' }
  if (combined.includes('user') || combined.includes('employee')) return { icon: User, color: 'text-green-600 bg-green-50' }
  if (combined.includes('alert') || combined.includes('warning') || combined.includes('overdue')) return { icon: AlertTriangle, color: 'text-orange-600 bg-orange-50' }
  if (combined.includes('success') || combined.includes('completed')) return { icon: CheckCircle, color: 'text-green-600 bg-green-50' }
  if (combined.includes('task')) return { icon: Clock, color: 'text-purple-600 bg-purple-50' }
  return { icon: Info, color: 'text-gray-600 bg-gray-50' }
}

export function NotificationsList() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const res = await get('/notifications')
      const data = res.data as Record<string, unknown>
      const items = data.data as Record<string, unknown>
      setNotifications((Array.isArray(items) ? items : items.data) as unknown as Notification[])
    } catch {
      toast.error('Failed to load notifications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const markAsRead = async (id: number) => {
    try {
      await put(`/notifications/${id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: 'read' as NotificationStatus } : n))
      )
    } catch {
      toast.error('Failed to mark notification as read')
    }
  }

  const markAllAsRead = async () => {
    try {
      await put('/notifications/read-all')
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, status: 'read' as NotificationStatus }))
      )
      toast.success('All notifications marked as read')
    } catch {
      toast.error('Failed to mark all notifications as read')
    }
  }

  const unreadCount = notifications.filter((n) => n.status === 'unread').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description={`${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`}
        action={{
          label: 'Mark All as Read',
          onClick: markAllAsRead,
          icon: <CheckCheck className="h-4 w-4" />,
        }}
      />

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : notifications.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <EmptyState
              icon={BellOff}
              title="No notifications"
              description="You're all caught up! New notifications will appear here."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification) => {
            const { icon: Icon, color } = getNotificationIcon(
              notification.title,
              notification.message
            )
            const isUnread = notification.status === 'unread'

            return (
              <Card
                key={notification.id}
                className={cn(
                  'cursor-pointer transition-colors hover:bg-muted/50',
                  isUnread && 'border-l-4 border-l-blue-500 bg-blue-50/30'
                )}
                onClick={() => {
                  if (isUnread) markAsRead(notification.id)
                }}
              >
                <CardContent className="flex items-start gap-4 py-4">
                  <div className={cn('rounded-lg p-2', color)}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className={cn(
                          'text-sm',
                          isUnread ? 'font-semibold' : 'font-medium'
                        )}
                      >
                        {notification.title}
                      </h3>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {getTimeAgo(notification.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                      {notification.message}
                    </p>
                  </div>
                  {isUnread && (
                    <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                  )}
                </CardContent>
                {notification !== notifications[notifications.length - 1] && <Separator />}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

