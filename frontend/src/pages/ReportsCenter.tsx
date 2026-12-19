import { ShoppingCart, Users, Package, Phone, BarChart3, RotateCcw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { get } from '@/lib/api'
import { useState, useEffect } from 'react'
import { formatCurrency } from '@/lib/utils'
import type { ApiResponse } from '@/types'

interface QuickStats {
  total_orders: number
  total_customers: number
  total_revenue: number
  total_calls: number
  monthly_orders: number
  monthly_revenue: number
  return_rate: number
}

export function ReportsCenter() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<QuickStats | null>(null)

  useEffect(() => {
    let active = true
    get<ApiResponse<QuickStats>>('/reports/summary')
      .then((res) => {
        if (active) setStats(res.data.data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const reportCards = [
    {
      title: 'Sales Report',
      description: 'View sales analytics, revenue trends, and export CSV / Excel / PDF.',
      icon: ShoppingCart,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      path: '/reports/sales',
    },
    {
      title: 'Employee Report',
      description: 'Track employee order volume, delivery rates, and export reports.',
      icon: Users,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      path: '/reports/employees',
    },
    {
      title: 'Order Report',
      description: 'Analyze order fulfillment, delivery status, risk levels, and sources.',
      icon: Package,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      path: '/reports/orders',
    },
    {
      title: 'Telesales Report',
      description: 'Monitor call performance, follow-ups, duration, and conversion metrics.',
      icon: Phone,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      path: '/reports/telesales',
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Live business analytics with CSV, Excel, and PDF downloads"
      />

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_orders.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">{stats.monthly_orders.toLocaleString()} this month</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Customers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_customers.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.total_revenue)}</div>
              <p className="text-xs text-muted-foreground">{formatCurrency(stats.monthly_revenue)} this month</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Calls</CardTitle>
              <Phone className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_calls.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Return Rate</CardTitle>
              <RotateCcw className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.return_rate}%</div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {reportCards.map((report) => (
          <Card
            key={report.title}
            className="cursor-pointer transition-shadow hover:shadow-md"
            onClick={() => navigate(report.path)}
          >
            <CardHeader className="flex flex-row items-center gap-4">
              <div className={`rounded-lg p-3 ${report.bgColor}`}>
                <report.icon className={`h-6 w-6 ${report.color}`} />
              </div>
              <CardTitle className="text-lg">{report.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{report.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
