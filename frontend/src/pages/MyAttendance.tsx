import { useState, useEffect, useCallback } from 'react'
import { LogOut, LogIn, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable } from '@/components/shared/DataTable'
import { get, post, put } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { Attendance } from '@/types'

/* eslint-disable react-hooks/set-state-in-effect */

export function MyAttendance() {
  const [records, setRecords] = useState<Attendance[]>([])
  const [todayRecord, setTodayRecord] = useState<Attendance | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

      const [recordsRes, todayRes] = await Promise.all([
        get(`/attendance/me?page=${page}&limit=20&fromDate=${monthStart}&toDate=${monthEnd}`),
        get('/attendance/me/today'),
      ])
      setRecords(((recordsRes.data as Record<string, unknown>).data ?? recordsRes.data) as unknown as Attendance[])
      setTotalPages(((recordsRes.data as Record<string, unknown>).totalPages as number) ?? 1)
      setTodayRecord(((todayRes.data as Record<string, unknown>)?.data ?? todayRes.data ?? null) as unknown as Attendance | null)
    } catch {
      toast.error('Failed to load attendance data')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleLogin = async () => {
    setActionLoading(true)
    try {
      const res = await post('/attendance/login')
      setTodayRecord(((res.data as Record<string, unknown>).data ?? res.data) as unknown as Attendance)
      toast.success('Logged in successfully!')
      fetchData()
    } catch {
      toast.error('Failed to record login')
    } finally {
      setActionLoading(false)
    }
  }

  const handleLogout = async () => {
    setActionLoading(true)
    try {
      const res = await put('/attendance/logout')
      setTodayRecord(((res.data as Record<string, unknown>).data ?? res.data) as unknown as Attendance)
      toast.success('Logged out successfully!')
      fetchData()
    } catch {
      toast.error('Failed to record logout')
    } finally {
      setActionLoading(false)
    }
  }

  const now = new Date()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  const presentCount = records.filter((r) => r.status === 'present').length
  const lateCount = records.filter((r) => r.status === 'late').length
  const partialCount = records.filter((r) => r.status === 'partial').length
  const absentCount = records.filter((r) => r.status === 'absent').length
  const total_hours = records.reduce((sum, r) => sum + (r.total_hours ?? 0), 0)

  const isLoggedIn = todayRecord?.login_time && !todayRecord?.logout_time
  const currentHours = todayRecord?.login_time
    ? ((new Date().getTime() - new Date(todayRecord.login_time).getTime()) / (1000 * 60 * 60)).toFixed(1)
    : '0.0'

  const columns = [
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
      render: (row: Attendance) => <StatusBadge status={row.status} />,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        description="Track your attendance and working hours"
      />

      <Card>
        <CardHeader>
          <CardTitle>Today's Status</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2 text-center sm:text-left">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Status:</span>
                  {isLoggedIn ? (
                    <span className="flex items-center gap-1 font-medium text-green-600">
                      <CheckCircle className="h-4 w-4" /> Clocked In
                    </span>
                  ) : todayRecord?.logout_time ? (
                    <span className="flex items-center gap-1 font-medium text-muted-foreground">
                      <XCircle className="h-4 w-4" /> Clocked Out
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 font-medium text-yellow-600">
                      <AlertCircle className="h-4 w-4" /> Not Clocked In
                    </span>
                  )}
                </div>
                {todayRecord?.login_time && (
                  <div className="flex items-center gap-2">
                    <LogIn className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      Login: {new Date(todayRecord.login_time).toLocaleTimeString('en-US', {
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}
                {todayRecord?.logout_time && (
                  <div className="flex items-center gap-2">
                    <LogOut className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      Logout: {new Date(todayRecord.logout_time).toLocaleTimeString('en-US', {
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}
                {isLoggedIn && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Current Hours: <strong>{currentHours}h</strong></span>
                  </div>
                )}
              </div>
              <div>
                {isLoggedIn ? (
                  <Button
                    variant="destructive"
                    onClick={handleLogout}
                    disabled={actionLoading}
                  >
                    <LogOut className="h-4 w-4" />
                    {actionLoading ? 'Logging out...' : 'Clock Out'}
                  </Button>
                ) : (
                  <Button
                    onClick={handleLogin}
                    disabled={actionLoading}
                  >
                    <LogIn className="h-4 w-4" />
                    {actionLoading ? 'Logging in...' : 'Clock In'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Days</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{daysInMonth}</div>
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
            <AlertCircle className="h-4 w-4 text-orange-600" />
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{total_hours.toFixed(1)}h</div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold">
          {now.toLocaleString('en-US', { month: 'long', year: 'numeric' })} Attendance
        </h3>
        <DataTable
          columns={columns}
          data={records as unknown as Record<string, unknown>[]}
          loading={loading}
          emptyMessage="No attendance records this month"
          pagination={{ page, totalPages, onPageChange: setPage }}
        />
      </div>
    </div>
  )
}

