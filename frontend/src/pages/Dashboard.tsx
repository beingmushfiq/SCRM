import { useEffect, useState } from 'react'
import {
  Users,
  ShoppingCart,
  DollarSign,
  Phone,
  Clock,
  Activity,
  ShieldAlert,
  Package,
  Truck,
  CheckCircle2,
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
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { ApiResponse, Order } from '@/types'

interface TrendPoint {
  date: string
  label: string
  orders: number
  revenue: number
}

interface DashboardData {
  role: string
  today_orders?: number
  month_orders?: number
  today_revenue?: number
  month_revenue?: number
  total_customers?: number
  total_orders?: number
  total_leads?: number
  today_calls?: number
  pending_orders?: number
  processing_orders?: number
  high_risk_orders?: number
  attendance_percentage?: number
  my_orders?: number
  my_month_orders?: number
  my_month_revenue?: number
  my_pending_orders?: number
  my_delivered_orders?: number
  my_leads?: number
  my_new_leads?: number
  my_converted_leads?: number
  conversion_rate?: number
  follow_ups_pending?: number
  my_assigned_orders?: number
  my_processing_orders?: number
  my_packed_orders?: number
  my_shipped_orders?: number
  daily_trend?: TrendPoint[]
  recent_orders?: Order[]
}

export function Dashboard() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    get<ApiResponse<DashboardData>>('/dashboard')
      .then((res) => {
        if (active) setData(res.data.data)
      })
      .catch(() => {
        if (active) setError('Failed to load live dashboard metrics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" description="Live overview of your workspace" />
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {error || 'No metrics available yet.'}
          </CardContent>
        </Card>
      </div>
    )
  }

  const kpiCards =
    data.role === 'admin'
      ? [
          { title: 'Total Customers', value: (data.total_customers ?? 0).toLocaleString(), icon: Users },
          { title: 'Total Orders', value: (data.total_orders ?? 0).toLocaleString(), icon: ShoppingCart },
          { title: "Today's Revenue", value: formatCurrency(data.today_revenue ?? 0), icon: DollarSign },
          { title: "Today's Calls", value: (data.today_calls ?? 0).toLocaleString(), icon: Phone },
          { title: 'Pending Orders', value: (data.pending_orders ?? 0).toLocaleString(), icon: Clock },
          { title: 'High-Risk COD', value: (data.high_risk_orders ?? 0).toLocaleString(), icon: ShieldAlert },
          { title: 'Attendance Today', value: `${data.attendance_percentage ?? 0}%`, icon: Activity },
          { title: 'Monthly Revenue', value: formatCurrency(data.month_revenue ?? 0), icon: DollarSign },
        ]
      : data.role === 'agent'
        ? [
            { title: 'My Orders', value: (data.my_orders ?? 0).toLocaleString(), icon: ShoppingCart },
            { title: 'This Month', value: (data.my_month_orders ?? 0).toLocaleString(), icon: Package },
            { title: 'Month Revenue', value: formatCurrency(data.my_month_revenue ?? 0), icon: DollarSign },
            { title: 'Pending Orders', value: (data.my_pending_orders ?? 0).toLocaleString(), icon: Clock },
            { title: 'Delivered (Month)', value: (data.my_delivered_orders ?? 0).toLocaleString(), icon: CheckCircle2 },
            { title: 'High-Risk COD', value: (data.high_risk_orders ?? 0).toLocaleString(), icon: ShieldAlert },
          ]
        : data.role === 'telesales'
          ? [
              { title: 'My Leads', value: (data.my_leads ?? 0).toLocaleString(), icon: Users },
              { title: 'New Leads', value: (data.my_new_leads ?? 0).toLocaleString(), icon: Clock },
              { title: 'Converted Leads', value: (data.my_converted_leads ?? 0).toLocaleString(), icon: CheckCircle2 },
              { title: "Today's Calls", value: (data.today_calls ?? 0).toLocaleString(), icon: Phone },
              { title: 'Conversion Rate', value: `${data.conversion_rate ?? 0}%`, icon: Activity },
              { title: 'Follow-ups', value: (data.follow_ups_pending ?? 0).toLocaleString(), icon: Clock },
            ]
          : [
              { title: 'Assigned Orders', value: (data.my_assigned_orders ?? 0).toLocaleString(), icon: ShoppingCart },
              { title: 'Processing', value: (data.my_processing_orders ?? 0).toLocaleString(), icon: Package },
              { title: 'Packed', value: (data.my_packed_orders ?? 0).toLocaleString(), icon: Package },
              { title: 'Shipped', value: (data.my_shipped_orders ?? 0).toLocaleString(), icon: Truck },
              { title: 'Delivered (Month)', value: (data.my_delivered_orders ?? 0).toLocaleString(), icon: CheckCircle2 },
              { title: 'High-Risk COD', value: (data.high_risk_orders ?? 0).toLocaleString(), icon: ShieldAlert },
            ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Live ${data.role} overview powered by your workspace data`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {data.daily_trend && data.daily_trend.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>7-Day Activity Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.daily_trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Bar
                  dataKey="orders"
                  name={data.role === 'telesales' ? 'Calls' : 'Orders'}
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="revenue"
                  name={data.role === 'telesales' ? 'Successful' : data.role === 'fulfillment' ? 'Delivered' : 'Revenue (BDT)'}
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {data.recent_orders && data.recent_orders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {data.recent_orders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => navigate(`/orders/${order.id}`)}
                  className="flex cursor-pointer items-center justify-between py-3 transition-colors hover:bg-muted/40"
                >
                  <div>
                    <p className="text-sm font-medium">
                      #{order.id} · {order.product_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {order.customer?.customer_name ?? `Customer #${order.customer_id}`} · Qty {order.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {order.risk_level && ['high', 'critical'].includes(order.risk_level) && (
                      <Badge variant="destructive" className="text-xs">
                        Risk {order.risk_score ?? 0}
                      </Badge>
                    )}
                    <span className="text-sm font-medium">{formatCurrency(Number(order.price))}</span>
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
