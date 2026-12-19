import { useState, useEffect, useCallback } from 'react'
import { Eye } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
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
} from '@/components/ui/dialog'
import { get } from '@/lib/api'
import { formatDateTime, cn } from '@/lib/utils'
import type { AuditLog as AuditLogType, User } from '@/types'

/* eslint-disable react-hooks/set-state-in-effect */

const actionColors: Record<string, string> = {
  create: 'bg-green-100 text-green-800 border-green-200',
  update: 'bg-blue-100 text-blue-800 border-blue-200',
  delete: 'bg-red-100 text-red-800 border-red-200',
  login: 'bg-purple-100 text-purple-800 border-purple-200',
  logout: 'bg-gray-100 text-gray-800 border-gray-200',
}

export function AuditLog() {
  const [logs, setLogs] = useState<AuditLogType[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [userFilter, setUserFilter] = useState<string>('all')
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d.toISOString().split('T')[0]
  })
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [expandedLog, setExpandedLog] = useState<AuditLogType | null>(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        per_page: '20',
        date_from: fromDate,
        date_to: toDate,
      })
      if (actionFilter !== 'all') params.set('action', actionFilter)
      if (userFilter !== 'all') params.set('user_id', userFilter)
      const res = await get(`/audit-logs?${params}`)
      const wrapper = res.data as Record<string, unknown>
      const items = wrapper.data as Record<string, unknown>
      setLogs((Array.isArray(items) ? items : items.data) as unknown as AuditLogType[])
      setTotalPages((items?.last_page as number) ?? 1)
    } catch {
      toast.error('Failed to load audit logs')
    } finally {
      setLoading(false)
    }
  }, [page, actionFilter, userFilter, fromDate, toDate])

  const fetchUsers = useCallback(async () => {
    try {
      const res = await get('/users')
      const data = res.data as Record<string, unknown>
      const items = data.data as Record<string, unknown>
      setUsers((Array.isArray(items) ? items : items.data) as unknown as User[])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const getUserName = (user_id: number | string | null | undefined) => {
    if (user_id === null || user_id === undefined) return 'System'
    const user = users.find((u) => String(u.id) === String(user_id))
    return user?.name ?? String(user_id)
  }

  const renderDiffView = (old_values: Record<string, unknown>, new_values: Record<string, unknown>) => {
    const allKeys = new Set([...Object.keys(old_values), ...Object.keys(new_values)])
    if (allKeys.size === 0) return <p className="text-sm text-muted-foreground">No changes recorded</p>

    return (
      <div className="space-y-2">
        {Array.from(allKeys).map((key) => {
          const oldVal = old_values[key]
          const newVal = new_values[key]
          const isChanged = JSON.stringify(oldVal) !== JSON.stringify(newVal)

          return (
            <div
              key={key}
              className={cn(
                'rounded-md border p-2 text-sm',
                isChanged ? 'border-orange-200 bg-orange-50' : 'border-border'
              )}
            >
              <p className="font-medium text-muted-foreground">{key}</p>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-xs text-red-600">Old:</span>
                  <pre className="mt-0.5 whitespace-pre-wrap text-xs text-muted-foreground">
                    {oldVal !== undefined ? JSON.stringify(oldVal, null, 2) : '-'}
                  </pre>
                </div>
                <div>
                  <span className="text-xs text-green-600">New:</span>
                  <pre className="mt-0.5 whitespace-pre-wrap text-xs text-muted-foreground">
                    {newVal !== undefined ? JSON.stringify(newVal, null, 2) : '-'}
                  </pre>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const columns = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (row: AuditLogType) => (
        <span className="text-xs">{formatDateTime(row.created_at)}</span>
      ),
    },
    {
      key: 'user_id',
      header: 'User',
      render: (row: AuditLogType) => (
        <span className="font-medium">{getUserName(row.user_id)}</span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row: AuditLogType) => (
        <Badge variant="outline" className={actionColors[row.action.toLowerCase()] ?? ''}>
          {row.action}
        </Badge>
      ),
    },
    {
      key: 'model_type',
      header: 'Model',
      render: (row: AuditLogType) => (
        <span className="text-sm">{row.model_type}</span>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      render: (row: AuditLogType) => {
        const hasChanges = Object.keys(row.old_values ?? {}).length > 0 || Object.keys(row.new_values ?? {}).length > 0
        return hasChanges ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation()
              setExpandedLog(row)
            }}
          >
            <Eye className="mr-1 h-3 w-3" />
            View Changes
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        )
      },
    },
    {
      key: 'ip_address',
      header: 'IP Address',
      render: (row: AuditLogType) => (
        <span className="font-mono text-xs">{row.ip_address || '-'}</span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Track all system activities and changes"
        breadcrumbs={[
          { label: 'Settings', href: '/settings/audit' },
          { label: 'Audit Log' },
        ]}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-48">
              <Label className="mb-1 block">Action Type</Label>
              <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPage(1) }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="create">Create</SelectItem>
                  <SelectItem value="update">Update</SelectItem>
                  <SelectItem value="delete">Delete</SelectItem>
                  <SelectItem value="login">Login</SelectItem>
                  <SelectItem value="logout">Logout</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Label className="mb-1 block">User</Label>
              <Select value={userFilter} onValueChange={(v) => { setUserFilter(v); setPage(1) }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Users" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Label className="mb-1 block">From Date</Label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => { setFromDate(e.target.value); setPage(1) }}
              />
            </div>
            <div className="w-48">
              <Label className="mb-1 block">To Date</Label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => { setToDate(e.target.value); setPage(1) }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={logs as unknown as Record<string, unknown>[]}
        loading={loading}
        emptyMessage="No audit log entries found"
        pagination={{ page, totalPages, onPageChange: setPage }}
      />

      <Dialog open={!!expandedLog} onOpenChange={(open) => { if (!open) setExpandedLog(null) }}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Change Details</DialogTitle>
          </DialogHeader>
          {expandedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Action:</span>{' '}
                  <span className="font-medium">{expandedLog.action}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Model:</span>{' '}
                  <span className="font-medium">{expandedLog.model_type}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">User:</span>{' '}
                  <span className="font-medium">{getUserName(expandedLog.user_id)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Time:</span>{' '}
                  <span className="font-medium">{formatDateTime(expandedLog.created_at)}</span>
                </div>
              </div>
              {renderDiffView(expandedLog.old_values ?? {}, expandedLog.new_values ?? {})}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

