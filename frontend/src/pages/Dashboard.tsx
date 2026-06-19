import { Users, ShoppingCart, DollarSign, Phone, Clock, Activity } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/shared/PageHeader'

const kpiCards = [
  {
    title: 'Total Customers',
    value: '1,234',
    change: '+12%',
    icon: Users,
    trend: 'up' as const,
  },
  {
    title: 'Total Orders',
    value: '456',
    change: '+8%',
    icon: ShoppingCart,
    trend: 'up' as const,
  },
  {
    title: "Today's Sales",
    value: '৳23,500',
    change: '+15%',
    icon: DollarSign,
    trend: 'up' as const,
  },
  {
    title: "Today's Calls",
    value: '89',
    change: '-3%',
    icon: Phone,
    trend: 'down' as const,
  },
  {
    title: 'Pending Orders',
    value: '34',
    change: '+5%',
    icon: Clock,
    trend: 'up' as const,
  },
  {
    title: 'Attendance %',
    value: '92%',
    change: '+2%',
    icon: Activity,
    trend: 'up' as const,
  },
]

const chartData = [
  { name: 'Mon', orders: 40, sales: 24 },
  { name: 'Tue', orders: 30, sales: 13 },
  { name: 'Wed', orders: 20, sales: 98 },
  { name: 'Thu', orders: 27, sales: 39 },
  { name: 'Fri', orders: 18, sales: 48 },
  { name: 'Sat', orders: 23, sales: 38 },
  { name: 'Sun', orders: 34, sales: 43 },
]

export function Dashboard() {
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of your business metrics" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpiCards.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
              <kpi.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <p
                className={`text-xs ${
                  kpi.trend === 'up' ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {kpi.change} from last period
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Weekly Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="sales" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
