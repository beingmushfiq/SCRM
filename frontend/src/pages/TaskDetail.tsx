import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Clock, User, Calendar, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { get, put } from '@/lib/api'
import { formatDate, formatDateTime } from '@/lib/utils'
import type { Task, TaskStatus, TaskPriority, User as UserType } from '@/types'

/* eslint-disable react-hooks/set-state-in-effect */

const priorityColors: Record<TaskPriority, string> = {
  urgent: 'bg-red-100 text-red-800 border-red-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  low: 'bg-green-100 text-green-800 border-green-200',
}

const statusActions: { status: TaskStatus; label: string }[] = [
  { status: 'pending', label: 'Start Task' },
  { status: 'in_progress', label: 'Mark Complete' },
  { status: 'completed', label: 'Reopen' },
  { status: 'overdue', label: 'Mark Complete' },
]

export function TaskDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [task, setTask] = useState<Task | null>(null)
  const [users, setUsers] = useState<UserType[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  const fetchData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const [taskRes, usersRes] = await Promise.all([
        get<{ data?: Task }>('/tasks/'),
        get<{ data?: UserType[] }>('/users'),
      ])
      setTask((taskRes.data.data ?? taskRes.data) as unknown as Task)
      setUsers((usersRes.data.data ?? usersRes.data) as unknown as UserType[])
    } catch {
      toast.error('Failed to load task details')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateStatus = async (new_status: TaskStatus) => {
    if (!task) return
    setUpdating(true)
    try {
      await put(`/tasks/${task.id}`, { status: new_status })
      setTask({ ...task, status: new_status })
      toast.success(`Task status updated to ${new_status.replace('_', ' ')}`)
    } catch {
      toast.error('Failed to update task status')
    } finally {
      setUpdating(false)
    }
  }

  const getUserName = (user_id: number | string | null | undefined) => {
    if (user_id === null || user_id === undefined) return '-'
    const user = users.find((u) => String(u.id) === String(user_id))
    return user?.name ?? String(user_id)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!task) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Task Not Found"
          breadcrumbs={[
            { label: 'Tasks', href: '/tasks' },
            { label: 'Not Found' },
          ]}
        />
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            The requested task could not be found.
          </CardContent>
        </Card>
      </div>
    )
  }

  const isOverdue = task.status !== 'completed' && !!task.due_date && new Date(task.due_date) < new Date()

  return (
    <div className="space-y-6">
      <PageHeader
        title={task.title}
        breadcrumbs={[
          { label: 'Tasks', href: '/tasks' },
          { label: task.title },
        ]}
        action={{
          label: 'Back to Tasks',
          onClick: () => navigate('/tasks'),
          icon: <ArrowLeft className="h-4 w-4" />,
        }}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Task Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Title</p>
                <p className={`text-lg font-semibold ${isOverdue ? 'text-red-600' : ''}`}>
                  {task.title}
                </p>
              </div>
              {task.description && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Description</p>
                  <p className="whitespace-pre-wrap text-sm">{task.description}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status Update</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {statusActions
                  .filter((action) => action.status !== task.status)
                  .map((action) => (
                    <Button
                      key={action.status}
                      variant={action.status === 'completed' ? 'default' : 'outline'}
                      disabled={updating}
                      onClick={() => updateStatus(action.status)}
                    >
                      {action.label}
                    </Button>
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <StatusBadge status={task.status.replace('_', ' ')} />
                <Badge variant="outline" className={priorityColors[task.priority]}>
                  {task.priority}
                </Badge>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Assigned To:</span>
                  <span className="font-medium">{getUserName(task.assigned_to)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Assigned By:</span>
                  <span className="font-medium">{getUserName(task.assigned_by)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Due Date:</span>
                  <span className={`font-medium ${isOverdue ? 'text-red-600' : ''}`}>
                    {task.due_date ? formatDate(task.due_date) : '—'}
                    {isOverdue && (
                      <AlertTriangle className="ml-1 inline h-3 w-3 text-red-600" />
                    )}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Created:</span>
                  <span>{formatDateTime(task.created_at)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Updated:</span>
                  <span>{formatDateTime(task.updated_at)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

