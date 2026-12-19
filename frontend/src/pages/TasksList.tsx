import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod/v4'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { get, post, put, del } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { Task, TaskStatus, TaskPriority, User } from '@/types'


const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  assigned_to: z.string().min(1, 'Assigned user is required'),
  due_date: z.string().min(1, 'Due date is required'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
})

type TaskFormData = z.infer<typeof taskSchema>

const priorityColors: Record<TaskPriority, string> = {
  urgent: 'bg-red-100 text-red-800 border-red-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  low: 'bg-green-100 text-green-800 border-green-200',
}

const statusCycle: TaskStatus[] = ['pending', 'in_progress', 'completed', 'overdue']

export function TasksList() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<Task | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      assigned_to: '',
      due_date: '',
      priority: 'medium',
    },
  })

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '20' })
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (priorityFilter !== 'all') params.set('priority', priorityFilter)
      const res = await get(`/tasks?${params}`)
      const data = res.data as Record<string, unknown>
      const items = data.data as Record<string, unknown>
      setTasks((Array.isArray(items) ? items : items.data) as unknown as Task[])
      setTotalPages(((Array.isArray(items) ? undefined : items.last_page) as number) ?? 1)
    } catch {
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, priorityFilter])

  const fetchUsers = useCallback(async () => {
    try {
      const res = await get('/users/assignees')
      setUsers(((res.data as { data?: User[] }).data ?? res.data) as unknown as User[])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const openCreate = () => {
    setEditingTask(null)
    reset({ title: '', description: '', assigned_to: '', due_date: '', priority: 'medium' })
    setDialogOpen(true)
  }

  const openEdit = (task: Task) => {
    setEditingTask(task)
    reset({
      title: task.title,
      description: task.description ?? '',
      assigned_to: String(task.assigned_to),
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
      priority: task.priority,
    })
    setDialogOpen(true)
  }

  const onSubmit = async (data: TaskFormData) => {
    try {
      if (editingTask) {
        await put(`/tasks/${editingTask.id}`, data)
        toast.success('Task updated successfully')
      } else {
        await post('/tasks', data)
        toast.success('Task created successfully')
      }
      setDialogOpen(false)
      fetchTasks()
    } catch {
      toast.error(editingTask ? 'Failed to update task' : 'Failed to create task')
    }
  }

  const handleDelete = async () => {
    if (!deleteDialog) return
    try {
      await del(`/tasks/${deleteDialog.id}`)
      toast.success('Task deleted successfully')
      fetchTasks()
    } catch {
      toast.error('Failed to delete task')
    }
  }

  const cycleStatus = async (task: Task) => {
    const currentIndex = statusCycle.indexOf(task.status)
    const nextStatus = statusCycle[(currentIndex + 1) % statusCycle.length]
    try {
      await put(`/tasks/${task.id}`, { status: nextStatus })
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
      )
      toast.success(`Status changed to ${nextStatus.replace('_', ' ')}`)
    } catch {
      toast.error('Failed to update status')
    }
  }

  const isOverdue = (task: Task) =>
    task.status !== 'completed' && !!task.due_date && new Date(task.due_date) < new Date()

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (row: Task) => (
        <span className={`font-medium ${isOverdue(row) ? 'text-red-600' : ''}`}>
          {row.title}
        </span>
      ),
    },
    {
      key: 'assigned_to',
      header: 'Assigned To',
      render: (row: Task) => {
        const user = users.find((u) => u.id === row.assigned_to)
        return user?.name ?? row.assigned_to
      },
    },
    {
      key: 'assigned_by',
      header: 'Assigned By',
      render: (row: Task) => {
        const user = users.find((u) => u.id === row.assigned_by)
        return user?.name ?? row.assigned_by
      },
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row: Task) => (
        <Badge variant="outline" className={priorityColors[row.priority]}>
          {row.priority}
        </Badge>
      ),
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (row: Task) => (
        <span className={isOverdue(row) ? 'font-medium text-red-600' : ''}>
          {row.due_date ? formatDate(row.due_date) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Task) => (
        <button onClick={(e: React.MouseEvent) => { e.stopPropagation(); cycleStatus(row) }}>
          <StatusBadge status={row.status.replace('_', ' ')} />
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row: Task) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e: React.MouseEvent) => { e.stopPropagation(); openEdit(row) }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e: React.MouseEvent) => { e.stopPropagation(); setDeleteDialog(row) }}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description="Manage and track tasks"
        action={{ label: 'Create Task', onClick: openCreate, icon: <Plus className="h-4 w-4" /> }}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="w-48">
              <Label className="mb-1 block">Status</Label>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Label className="mb-1 block">Priority</Label>
              <Select value={priorityFilter} onValueChange={(v) => { setPriorityFilter(v); setPage(1) }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={tasks as unknown as Record<string, unknown>[]}
        loading={loading}
        emptyMessage="No tasks found"
        onRowClick={(row) => {
          const task = tasks.find((t) => t.id === (row as unknown as Task).id)
          if (task) openEdit(task)
        }}
        pagination={{ page, totalPages, onPageChange: setPage }}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingTask ? 'Edit Task' : 'Create Task'}</DialogTitle>
            <DialogDescription>
              {editingTask ? 'Update the task details below.' : 'Fill in the details to create a new task.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" {...register('title')} placeholder="Task title" />
              {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" {...register('description')} placeholder="Task description" rows={3} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="assigned_to">Assigned To</Label>
              <Select value={watch('assigned_to')} onValueChange={(v) => setValue('assigned_to', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.assigned_to && <p className="text-sm text-destructive">{errors.assigned_to.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="due_date">Due Date</Label>
                <Input id="due_date" type="date" {...register('due_date')} />
                {errors.due_date && <p className="text-sm text-destructive">{errors.due_date.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
              <Select value={watch('priority')} onValueChange={(v) => setValue('priority', v as TaskPriority)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : editingTask ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteDialog}
        onOpenChange={(open: boolean) => { if (!open) setDeleteDialog(null) }}
        title="Delete Task"
        description={`Are you sure you want to delete "${deleteDialog?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  )
}

