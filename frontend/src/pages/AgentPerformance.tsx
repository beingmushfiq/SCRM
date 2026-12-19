import { useState, useEffect, useCallback } from 'react'
import { TrendingUp, Award, ShoppingCart, Clock, RotateCcw, ListTodo } from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { DataTable } from '@/components/shared/DataTable'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { get } from '@/lib/api'
import type { User } from '@/types'

/* eslint-disable react-hooks/set-state-in-effect */

interface PerformanceData {
  user_id: string
  userName: string
  overallScore: number
  ordersScore: number
  attendanceScore: number
  returnRateScore: number
  tasksScore: number
  monthlyTrend: { month: string; score: number; orders: number }[]
}

interface ComparisonRow {
  user_id: string
  userName: string
  overallScore: number
  ordersScore: number
  attendanceScore: number
  returnRateScore: number
  tasksScore: number
  rank: number
}

const SCORE_WEIGHTS = {
  orders: 40,
  attendance: 20,
  returnRate: 20,
  tasks: 20,
}

export function AgentPerformance() {
  const [users, setUsers] = useState<User[]>([])
  const [selectedUser, setSelectedUser] = useState<string>('')
  const [performance, setPerformance] = useState<PerformanceData | null>(null)
  const [comparison, setComparison] = useState<ComparisonRow[]>([])
  const [loading, setLoading] = useState(true)
  const [isAgent, setIsAgent] = useState(false)

  const fetchUsers = useCallback(async () => {
    try {
      const res = await get<{ data?: unknown }>('/users')
      const items = res.data.data as unknown
      const userList = Array.isArray(items) ? items : (items as { data?: User[] })?.data ?? []
      setUsers(userList as User[])

      const stored = localStorage.getItem('user')
      if (stored) {
        const currentUser = JSON.parse(stored)
        if (currentUser.role !== 'admin' && currentUser.id) {
          setSelectedUser(currentUser.id)
          setIsAgent(true)
        } else if (userList.length > 0) {
          setSelectedUser(userList[0].id)
        }
      } else if (userList.length > 0) {
        setSelectedUser(userList[0].id)
      }
    } catch {
      toast.error('Failed to load users')
    }
  }, [])

  const mapToPerformanceData = (raw: { user?: { id: string; name: string }; performance?: Record<string, unknown> }): PerformanceData => {
    const perf = raw.performance ?? {}
    return {
      user_id: String(raw.user?.id ?? ''),
      userName: String(raw.user?.name ?? ''),
      overallScore: Number(perf.overall_score ?? 0),
      ordersScore: Number(perf.order_score ?? 0),
      attendanceScore: Number(perf.attendance_score ?? 0),
      tasksScore: Number(perf.task_score ?? 0),
      returnRateScore: 0,
      monthlyTrend: [],
    }
  }

  const mapToComparisonRow = (raw: { user?: { id: string; name: string }; performance?: Record<string, unknown> }): ComparisonRow => {
    const perf = raw.performance ?? {}
    return {
      user_id: String(raw.user?.id ?? ''),
      userName: String(raw.user?.name ?? ''),
      overallScore: Number(perf.overall_score ?? 0),
      ordersScore: Number(perf.order_score ?? 0),
      attendanceScore: Number(perf.attendance_score ?? 0),
      tasksScore: Number(perf.task_score ?? 0),
      returnRateScore: 0,
      rank: 0,
    }
  }

  const fetchPerformance = useCallback(async (user_id: string) => {
    if (!user_id) return
    setLoading(true)
    try {
      const [perfRes, compRes] = await Promise.all([
        get<{ data?: { user?: { id: string; name: string }; performance?: Record<string, unknown> } }>(`/performance/${user_id}`),
        get<{ data?: Array<{ user?: { id: string; name: string }; performance?: Record<string, unknown> }> }>('/performance'),
      ])

      const perfRaw = perfRes.data.data ?? perfRes.data as unknown as { user?: { id: string; name: string }; performance?: Record<string, unknown> }
      setPerformance(mapToPerformanceData(perfRaw))

      const compItems = compRes.data.data as unknown as Array<{ user?: { id: string; name: string }; performance?: Record<string, unknown> }> | undefined
      const compArray = Array.isArray(compItems) ? compItems.map(mapToComparisonRow) : []
      compArray.sort((a, b) => b.overallScore - a.overallScore)
      compArray.forEach((row, i) => { row.rank = i + 1 })
      setComparison(compArray)
    } catch {
      toast.error('Failed to load performance data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    if (selectedUser) {
      fetchPerformance(selectedUser)
    }
  }, [selectedUser, fetchPerformance])

  const comparisonColumns = [
    {
      key: 'rank',
      header: 'Rank',
      render: (row: ComparisonRow) => (
        <span className={`font-bold ${row.rank <= 3 ? 'text-yellow-600' : ''}`}>
          #{row.rank}
        </span>
      ),
    },
    {
      key: 'userName',
      header: 'Agent',
      render: (row: ComparisonRow) => (
        <span className="font-medium">{row.userName}</span>
      ),
    },
    {
      key: 'overallScore',
      header: 'Overall',
      render: (row: ComparisonRow) => (
        <span className="font-bold">{row.overallScore}%</span>
      ),
    },
    {
      key: 'ordersScore',
      header: `Orders (${SCORE_WEIGHTS.orders}%)`,
      render: (row: ComparisonRow) => `${row.ordersScore}%`,
    },
    {
      key: 'attendanceScore',
      header: `Attendance (${SCORE_WEIGHTS.attendance}%)`,
      render: (row: ComparisonRow) => `${row.attendanceScore}%`,
    },
    {
      key: 'returnRateScore',
      header: `Return Rate (${SCORE_WEIGHTS.returnRate}%)`,
      render: (row: ComparisonRow) => `${row.returnRateScore}%`,
    },
    {
      key: 'tasksScore',
      header: `Tasks (${SCORE_WEIGHTS.tasks}%)`,
      render: (row: ComparisonRow) => `${row.tasksScore}%`,
    },
  ]

  const breakdownItems = [
    { label: 'Orders', score: performance?.ordersScore ?? 0, weight: SCORE_WEIGHTS.orders, icon: ShoppingCart, color: 'bg-blue-500' },
    { label: 'Attendance', score: performance?.attendanceScore ?? 0, weight: SCORE_WEIGHTS.attendance, icon: Clock, color: 'bg-green-500' },
    { label: 'Return Rate', score: performance?.returnRateScore ?? 0, weight: SCORE_WEIGHTS.returnRate, icon: RotateCcw, color: 'bg-orange-500' },
    { label: 'Tasks', score: performance?.tasksScore ?? 0, weight: SCORE_WEIGHTS.tasks, icon: ListTodo, color: 'bg-purple-500' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agent Performance"
        description="Track and compare agent performance metrics"
      />

      {!isAgent && (
        <Card>
          <CardContent className="pt-6">
            <div className="w-64">
              <Label className="mb-1 block">Select Agent</Label>
              <Select value={selectedUser} onValueChange={setSelectedUser}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose an agent" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)}>
                      {user.name} ({user.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : performance ? (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Performance Score
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4">
                <div className="relative h-40 w-40">
                  <svg className="h-40 w-40 -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                      className="text-muted"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                      strokeDasharray={`${(performance.overallScore / 100) * 314} 314`}
                      strokeLinecap="round"
                      className={
                        performance.overallScore >= 80
                          ? 'text-green-500'
                          : performance.overallScore >= 60
                          ? 'text-yellow-500'
                          : 'text-red-500'
                      }
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold">{performance.overallScore}%</span>
                    <span className="text-xs text-muted-foreground">Overall</span>
                  </div>
                </div>
                <div className="w-full space-y-3">
                  {breakdownItems.map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <item.icon className="h-4 w-4 text-muted-foreground" />
                          <span>{item.label}</span>
                        </div>
                        <span className="font-medium">{item.score}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted">
                        <div
                          className={`h-2 rounded-full ${item.color}`}
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">Weight: {item.weight}%</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Monthly Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                {performance.monthlyTrend && performance.monthlyTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={performance.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis yAxisId="left" domain={[0, 100]} />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Legend />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="score"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        name="Score %"
                        dot={{ r: 4 }}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="orders"
                        stroke="#10b981"
                        strokeWidth={2}
                        name="Orders"
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-[350px] items-center justify-center text-muted-foreground">
                    No trend data available
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Agent Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={comparisonColumns}
                data={comparison as unknown as Record<string, unknown>[]}
                loading={false}
                emptyMessage="No comparison data available"
              />
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Select an agent to view performance data
          </CardContent>
        </Card>
      )}
    </div>
  )
}
