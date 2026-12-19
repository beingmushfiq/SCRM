import { useState, useEffect, useCallback } from 'react'
import { Download, Users, Clock, CheckCircle, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { get } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { Attendance, User } from '@/types'

/* eslint-disable react-hooks/set-state-in-effect */

export function AttendanceList() {
  const [records, setRecords] = useState<Attendance[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date()
    d.setDate(1)
    return d.toISOString().split('T')[0]
  })
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0])
  const [userFilter, setUserFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchRecords = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        per_page: '20',
        date_from: fromDate,
        date_to: toDate,
      })
      if (userFilter !== 'all') params.set('user_id', userFilter)
      const res = await get(`/attendance?${params}`)
      const wrapper = res.data as Record<string, unknown>
      const items = wrapper.data as Record<string, unknown>
      setRecords((Array.isArray(items) ? items : items.data) as unknown as Attendance[])
      setTotalPages((items?.last_page as number) ?? 1)
    } catch {
      toast.error('Failed to load attendance records')
    } finally {
      setLoading(false)
    }
  }, [page, fromDate, toDate, userFilter])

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
    fetchRecords()
  }, [fetchRecords])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const getUserName = (user_id: number | string) => {
    const user = users.find((u) => String(u.id) === String(user_id))
    return user?.name ?? String(user_id)
  }

  const presentCount = records.filter((r) => r.status === 'present').length
  const lateCount = records.filter((r) => r.status === 'late').length
  const partialCount = records.filter((r) => r.status === 'partial').length
  const absentCount = records.filter((r) => r.status === 'absent').length
  const total_hours = records.reduce((sum, r) => sum + (r.total_hours ?? 0), 0)

  const columns = [
    {
      key: 'user_id',
      header: 'User Name',
      render: (row: Attendance) => (
        <span className="font-medium">{getUserName(row.user_id)}</span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (row: Attendance) => formatDate(row.date),
    },
    {
      key: 'login_time',
      header: 'Login Time',
      render: (row: Attendance) =>
        row.login_time
          ? new Date(row.login_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
          : '-',
    },
    {
      key: 'logout_time',
      header: 'Logout Time',
      render: (row: Attendance) =>
        row.logout_time
          ? new Date(row.logout_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
          : '-',
    },
    {
      key: 'total_hours',
      header: 'Total Hours',
      render: (row: Attendance) => (
        <span className="font-medium">{(row.total_hours ?? 0).toFixed(1)}h</span>
      ),
    },
    {
      key: 'shift',
      header: 'Shift',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Attendance) => (
        <StatusBadge status={row.status} />
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        description="View and manage employee attendance records"
        action={{
          label: 'Export',
          onClick: () => toast.info('Export feature coming soon'),
          icon: <Download className="h-4 w-4" />,
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{records.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{presentCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Late</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{lateCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Partial</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{partialCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{absentCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-4">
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
            <div className="w-48">
              <Label className="mb-1 block">Employee</Label>
              <Select value={userFilter} onValueChange={(v) => { setUserFilter(v); setPage(1) }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Employees" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-muted-foreground">
              Total Hours: <span className="font-bold">{total_hours.toFixed(1)}h</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={records as unknown as Record<string, unknown>[]}
        loading={loading}
        emptyMessage="No attendance records found"
        pagination={{ page, totalPages, onPageChange: setPage }}
      />
    </div>
  )
}

