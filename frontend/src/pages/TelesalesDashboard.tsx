import { useState, useEffect, useCallback } from 'react'
import {
  Phone,
  PhoneCall,
  TrendingUp,
  CheckCircle,
  XCircle,
  PhoneOff,
  Clock,
  BarChart3,
  Filter,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get } from '@/lib/api'
import type { CallLog, ApiResponse } from '@/types'

interface TelesalesMetrics {
  todayCalls: number
  weekCalls: number
  conversionRate: number
  successRatio: number
}

const PLACEHOLDER_METRICS: TelesalesMetrics = {
  todayCalls: 47,
  weekCalls: 218,
  conversionRate: 23.5,
  successRatio: 68.2,
}

const PLACEHOLDER_HOURLY_DATA = [
  { hour: '9 AM', calls: 5 },
  { hour: '10 AM', calls: 8 },
  { hour: '11 AM', calls: 12 },
  { hour: '12 PM', calls: 6 },
  { hour: '1 PM', calls: 3 },
  { hour: '2 PM', calls: 9 },
  { hour: '3 PM', calls: 11 },
  { hour: '4 PM', calls: 7 },
  { hour: '5 PM', calls: 4 },
]

const PLACEHOLDER_RECENT_CALLS: CallLog[] = [
  {
    id: 'c1',
    leadId: '1',
    telesalesId: 'user-1',
    callDate: '2026-06-19T14:30:00Z',
    callDuration: 180,
    callStatus: 'success',
    remarks: 'Customer interested in premium features.',
    createdAt: '2026-06-19T14:30:00Z',
  },
  {
    id: 'c2',
    leadId: '2',
    telesalesId: 'user-1',
    callDate: '2026-06-19T14:15:00Z',
    callDuration: 45,
    callStatus: 'no_response',
    remarks: 'No answer.',
    createdAt: '2026-06-19T14:15:00Z',
  },
  {
    id: 'c3',
    leadId: '3',
    telesalesId: 'user-2',
    callDate: '2026-06-19T13:45:00Z',
    callDuration: 300,
    callStatus: 'confirmed',
    remarks: 'Order confirmed for 2 units.',
    createdAt: '2026-06-19T13:45:00Z',
  },
  {
    id: 'c4',
    leadId: '4',
    telesalesId: 'user-2',
    callDate: '2026-06-19T13:20:00Z',
    callDuration: 90,
    callStatus: 'rejected',
    remarks: 'Customer not interested.',
    createdAt: '2026-06-19T13:20:00Z',
  },
  {
    id: 'c5',
    leadId: '5',
    telesalesId: 'user-1',
    callDate: '2026-06-19T12:50:00Z',
    callDuration: 120,
    callStatus: 'follow_up',
    remarks: 'Will call back tomorrow.',
    createdAt: '2026-06-19T12:50:00Z',
  },
  {
    id: 'c6',
    leadId: '6',
    telesalesId: 'user-3',
    callDate: '2026-06-19T12:30:00Z',
    callDuration: 60,
    callStatus: 'busy',
    remarks: 'Line busy.',
    createdAt: '2026-06-19T12:30:00Z',
  },
  {
    id: 'c7',
    leadId: '7',
    telesalesId: 'user-1',
    callDate: '2026-06-19T12:00:00Z',
    callDuration: 240,
    callStatus: 'success',
    remarks: 'Customer wants to upgrade.',
    createdAt: '2026-06-19T12:00:00Z',
  },
  {
    id: 'c8',
    leadId: '8',
    telesalesId: 'user-2',
    callDate: '2026-06-19T11:40:00Z',
    callDuration: 150,
    callStatus: 'success',
    remarks: 'Converted to order.',
    createdAt: '2026-06-19T11:40:00Z',
  },
  {
    id: 'c9',
    leadId: '9',
    telesalesId: 'user-1',
    callDate: '2026-06-19T11:10:00Z',
    callDuration: 30,
    callStatus: 'no_response',
    remarks: 'Voicemail left.',
    createdAt: '2026-06-19T11:10:00Z',
  },
  {
    id: 'c10',
    leadId: '10',
    telesalesId: 'user-3',
    callDate: '2026-06-19T10:50:00Z',
    callDuration: 200,
    callStatus: 'confirmed',
    remarks: 'Scheduled delivery for Friday.',
    createdAt: '2026-06-19T10:50:00Z',
  },
]

const funnelData = [
  { name: 'Total Leads', value: 100, fill: '#3b82f6' },
  { name: 'Contacted', value: 72, fill: '#60a5fa' },
  { name: 'Interested', value: 45, fill: '#93c5fd' },
  { name: 'Confirmed', value: 28, fill: '#10b981' },
  { name: 'Converted', value: 18, fill: '#059669' },
]

export function TelesalesDashboard() {
  const [metrics, setMetrics] = useState<TelesalesMetrics>(PLACEHOLDER_METRICS)
  const [hourlyData, setHourlyData] = useState(PLACEHOLDER_HOURLY_DATA)
  const [recentCalls, setRecentCalls] = useState<CallLog[]>(PLACEHOLDER_RECENT_CALLS)
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const fetchDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (dateFrom) params.from = dateFrom
      if (dateTo) params.to = dateTo

      const [metricsRes, hourlyRes, callsRes] = await Promise.allSettled([
        get<ApiResponse<TelesalesMetrics>>('/telesales/metrics', { params }),
        get<ApiResponse<{ hour: string; calls: number }[]>>('/telesales/hourly', { params }),
        get<ApiResponse<CallLog[]>>('/telesales/recent-calls', { params }),
      ])

      if (metricsRes.status === 'fulfilled') setMetrics(metricsRes.value.data.data)
      if (hourlyRes.status === 'fulfilled') setHourlyData(hourlyRes.value.data.data)
      if (callsRes.status === 'fulfilled') setRecentCalls(callsRes.value.data.data)
    } catch {
      // Use placeholder data
    } finally {
      setLoading(false)
    }
  }, [dateFrom, dateTo])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard()
  }, [fetchDashboard])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${String(secs).padStart(2, '0')}`
  }

  const getCallStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
      case 'confirmed':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-600" />
      case 'no_response':
        return <PhoneOff className="h-4 w-4 text-yellow-600" />
      case 'busy':
        return <Phone className="h-4 w-4 text-orange-600" />
      case 'follow_up':
        return <Clock className="h-4 w-4 text-blue-600" />
      default:
        return <PhoneCall className="h-4 w-4" />
    }
  }

  const kpiCards = [
    {
      title: "Today's Calls",
      value: metrics.todayCalls,
      icon: PhoneCall,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Calls This Week',
      value: metrics.weekCalls,
      icon: BarChart3,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      title: 'Conversion Rate',
      value: `${metrics.conversionRate}%`,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
    },
    {
      title: 'Success Ratio',
      value: `${metrics.successRatio}%`,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
  ]

  const callColumns = [
    {
      key: 'callDate',
      header: 'Time',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return new Date(call.callDate).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      },
    },
    {
      key: 'leadId',
      header: 'Lead ID',
    },
    {
      key: 'callDuration',
      header: 'Duration',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return formatDuration(call.callDuration)
      },
    },
    {
      key: 'callStatus',
      header: 'Status',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return (
          <div className="flex items-center gap-2">
            {getCallStatusIcon(call.callStatus)}
            <StatusBadge status={call.callStatus.replace('_', ' ')} />
          </div>
        )
      },
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return (
          <p className="max-w-[200px] truncate text-sm text-muted-foreground">
            {call.remarks || '-'}
          </p>
        )
      },
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telesales Dashboard"
        description="Telesales performance overview"
      />

      {/* Date Range Filter */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <Label htmlFor="dateFrom">From</Label>
              <Input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-[160px]"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dateTo">To</Label>
              <Input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-[160px]"
              />
            </div>
            <Button variant="outline" onClick={fetchDashboard}>
              <Filter className="mr-2 h-4 w-4" />
              Apply Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <div className={`rounded-lg p-2 ${kpi.bgColor}`}>
                <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Call Volume Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Call Volume (Today)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" fontSize={12} tickLine={false} />
                <YAxis fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid hsl(var(--border))',
                    background: 'hsl(var(--background))',
                  }}
                />
                <Bar
                  dataKey="calls"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                  name="Calls"
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Conversion Funnel */}
        <Card>
          <CardHeader>
            <CardTitle>Conversion Funnel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {funnelData.map((stage, index) => {
                const widthPercent = (stage.value / funnelData[0].value) * 100
                return (
                  <div key={stage.name} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{stage.name}</span>
                      <span className="text-muted-foreground">{stage.value}</span>
                    </div>
                    <div className="relative h-8 w-full overflow-hidden rounded-md bg-muted">
                      <div
                        className="absolute inset-y-0 left-0 rounded-md transition-all duration-500"
                        style={{
                          width: `${widthPercent}%`,
                          backgroundColor: stage.fill,
                        }}
                      />
                      <div className="relative z-10 flex h-full items-center justify-center">
                        <span className="text-xs font-medium text-white drop-shadow">
                          {index > 0
                            ? `${((stage.value / funnelData[index - 1].value) * 100).toFixed(1)}%`
                            : '100%'}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Calls Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Calls (Last 10)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={callColumns}
            data={recentCalls as unknown as Record<string, unknown>[]}
            emptyMessage="No recent calls found"
          />
        </CardContent>
      </Card>
    </div>
  )
}
