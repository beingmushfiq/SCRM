import { ShoppingCart, Users, Package, Phone, BarChart3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { get } from '@/lib/api'
import { useState, useEffect, useCallback } from 'react'
import { formatCurrency } from '@/lib/utils'

/* eslint-disable react-hooks/set-state-in-effect */

interface QuickStats {
  totalOrders: number
  totalCustomers: number
  totalRevenue: number
  totalCalls: number
  monthlyOrders: number
  monthlyRevenue: number
}

export function ReportsCenter() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<QuickStats | null>(null)

  const fetchStats = useCallback(async () => {
    try {
      const res = await get('/reports/summary')
      setStats(((res.data as Record<string, unknown>).data ?? res.data) as unknown as QuickStats)
    } catch {
      // silent - stats are optional
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  const reportCards = [
    {
      title: 'Sales Report',
      description: 'View sales analytics, revenue trends, and order performance metrics.',
      icon: ShoppingCart,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      path: '/reports/sales',
    },
    {
      title: 'Employee Report',
      description: 'Track employee attendance, performance scores, and activity summaries.',
      icon: Users,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      path: '/reports/employees',
    },
    {
      title: 'Order Report',
      description: 'Analyze order fulfillment, delivery status, and return rates.',
      icon: Package,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      path: '/reports/orders',
    },
    {
      title: 'Telesales Report',
      description: 'Monitor call performance, lead conversion rates, and telesales KPIs.',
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
        description="View and generate business reports"
      />

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalOrders.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                {stats.monthlyOrders.toLocaleString()} this month
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalCustomers.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
              <p className="text-xs text-muted-foreground">
                {formatCurrency(stats.monthlyRevenue)} this month
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Calls</CardTitle>
              <Phone className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalCalls.toLocaleString()}</div>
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
              <div>
                <CardTitle className="text-lg">{report.title}</CardTitle>
              </div>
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

