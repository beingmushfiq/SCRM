import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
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
import type { User, UserRole, UserStatus } from '@/types'


const userSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').optional().or(z.literal('')),
  role: z.enum(['admin', 'agent', 'telesales', 'fulfillment']),
  phone: z.string().min(1, 'Phone is required'),
  shift: z.string().min(1, 'Shift is required'),
  status: z.enum(['active', 'inactive', 'suspended']),
})

type UserFormData = z.infer<typeof userSchema>

const roleColors: Record<UserRole, string> = {
  admin: 'bg-purple-100 text-purple-800 border-purple-200',
  agent: 'bg-blue-100 text-blue-800 border-blue-200',
  telesales: 'bg-green-100 text-green-800 border-green-200',
  fulfillment: 'bg-orange-100 text-orange-800 border-orange-200',
}

export function UserManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<User | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'agent',
      phone: '',
      shift: 'morning',
      status: 'active',
    },
  })

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await get(`/users?page=${page}&per_page=20`)
      const data = res.data as Record<string, unknown>
      const items = data.data as Record<string, unknown>
      setUsers((Array.isArray(items) ? items : items.data) as unknown as User[])
      setTotalPages((items?.last_page as number) ?? 1)
    } catch {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const openCreate = () => {
    setEditingUser(null)
    reset({ name: '', email: '', password: '', role: 'agent', phone: '', shift: 'morning', status: 'active' })
    setDialogOpen(true)
  }

  const openEdit = (user: User) => {
    setEditingUser(user)
    reset({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      phone: user.phone ?? '',
      shift: user.shift ?? 'morning',
      status: user.status,
    })
    setDialogOpen(true)
  }

  const onSubmit = async (data: UserFormData) => {
    try {
      const payload = { ...data }
      if (editingUser && !payload.password) {
        delete payload.password
      }
      if (editingUser) {
        await put(`/users/${editingUser.id}`, payload)
        toast.success('User updated successfully')
      } else {
        await post('/users', payload)
        toast.success('User created successfully')
      }
      setDialogOpen(false)
      fetchUsers()
    } catch {
      toast.error(editingUser ? 'Failed to update user' : 'Failed to create user')
    }
  }

  const handleDelete = async () => {
    if (!deleteDialog) return
    try {
      await del(`/users/${deleteDialog.id}`)
      toast.success('User deleted successfully')
      fetchUsers()
    } catch {
      toast.error('Failed to delete user')
    }
  }

  const toggleStatus = async (user: User) => {
    const new_status: UserStatus = user.status === 'active' ? 'inactive' : 'active'
    try {
      await put(`/users/${user.id}`, { status: new_status })
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: new_status } : u))
      )
      toast.success(`User ${new_status === 'active' ? 'activated' : 'deactivated'}`)
    } catch {
      toast.error('Failed to update user status')
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (row: User) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: 'email',
      header: 'Email',
    },
    {
      key: 'phone',
      header: 'Phone',
    },
    {
      key: 'role',
      header: 'Role',
      render: (row: User) => (
        <Badge variant="outline" className={roleColors[row.role]}>
          {row.role}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: User) => <StatusBadge status={row.status} />,
    },
    {
      key: 'shift',
      header: 'Shift',
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (row: User) => formatDate(row.created_at),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row: User) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e: React.MouseEvent) => { e.stopPropagation(); toggleStatus(row) }}
            title={row.status === 'active' ? 'Deactivate' : 'Activate'}
          >
            {row.status === 'active' ? (
              <ToggleRight className="h-4 w-4 text-green-600" />
            ) : (
              <ToggleLeft className="h-4 w-4 text-muted-foreground" />
            )}
          </Button>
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
        title="User Management"
        description="Manage system users and their roles"
        breadcrumbs={[
          { label: 'Settings', href: '/settings/users' },
          { label: 'Users' },
        ]}
        action={{ label: 'Add User', onClick: openCreate, icon: <Plus className="h-4 w-4" /> }}
      />

      <DataTable
        columns={columns}
        data={users as unknown as Record<string, unknown>[]}
        loading={loading}
        emptyMessage="No users found"
        searchable
        onRowClick={(row) => {
          const user = users.find((u) => u.id === (row as unknown as User).id)
          if (user) openEdit(user)
        }}
        pagination={{ page, totalPages, onPageChange: setPage }}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User' : 'Add User'}</DialogTitle>
            <DialogDescription>
              {editingUser ? 'Update the user details below.' : 'Fill in the details to create a new user.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" {...register('name')} placeholder="Full name" />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register('email')} placeholder="user@example.com" />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">
                Password {editingUser && '(leave blank to keep current)'}
              </Label>
              <Input
                id="password"
                type="password"
                {...register('password')}
                placeholder={editingUser ? '••••••••' : 'Enter password'}
              />
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select value={watch('role')} onValueChange={(v) => setValue('role', v as UserRole)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="agent">Agent</SelectItem>
                    <SelectItem value="telesales">Telesales</SelectItem>
                    <SelectItem value="fulfillment">Fulfillment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" {...register('phone')} placeholder="Phone number" />
                {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="shift">Shift</Label>
                <Select value={watch('shift')} onValueChange={(v) => setValue('shift', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="morning">Morning</SelectItem>
                    <SelectItem value="afternoon">Afternoon</SelectItem>
                    <SelectItem value="evening">Evening</SelectItem>
                    <SelectItem value="night">Night</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={watch('status')} onValueChange={(v) => setValue('status', v as UserStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : editingUser ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteDialog}
        onOpenChange={(open: boolean) => { if (!open) setDeleteDialog(null) }}
        title="Delete User"
        description={`Are you sure you want to delete "${deleteDialog?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  )
}

