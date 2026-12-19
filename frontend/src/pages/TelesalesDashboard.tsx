import { useEffect, useState } from 'react'
import { Phone, PhoneCall, Target, Clock } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get } from '@/lib/api'
import type { ApiResponse, CallLog } from '@/types'

interface TelesalesData {
  today_calls?: number
  total_calls?: number
  successful_calls?: number
  conversion_rate?: number
  follow_ups_pending?: number
  avg_call_duration?: number
  daily_trend?: { label: string; orders: number; revenue: number }[]
  recent_calls?: CallLog[]
}

export function TelesalesDashboard() {
  const [data, setData] = useState<TelesalesData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    get<ApiResponse<TelesalesData>>('/dashboard')
      .then((res) => {
        if (active) setData(res.data.data)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Telesales Dashboard" description="Live call metrics and conversion performance" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s Calls</CardTitle>
            <Phone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{data?.today_calls ?? 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Successful Calls</CardTitle>
            <PhoneCall className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{data?.successful_calls ?? 0}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{data?.conversion_rate ?? 0}%</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Follow-ups Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{data?.follow_ups_pending ?? 0}</div></CardContent>
        </Card>
      </div>

      {data?.daily_trend && (
        <Card>
          <CardHeader><CardTitle>7-Day Call Activity</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.daily_trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="orders" name="Calls" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="revenue" name="Successful" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Recent Calls</CardTitle></CardHeader>
        <CardContent>
          {!data?.recent_calls || data.recent_calls.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No calls logged yet.</p>
          ) : (
            <div className="divide-y">
              {data.recent_calls.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium">{c.lead?.name ?? `Lead #${c.lead_id}`}</p>
                    <p className="text-xs text-muted-foreground">{c.remarks || 'No remarks'} · {c.call_duration}s</p>
                  </div>
                  <StatusBadge status={c.call_status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
