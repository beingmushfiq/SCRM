import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Phone, MapPin, Clock, ShoppingCart, RotateCcw, RefreshCw, User } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { EmptyState } from '@/components/shared/EmptyState'
import { formatDate, formatDateTime } from '@/lib/utils'
import { get } from '@/lib/api'
import type { Customer, Order, Return, Exchange, OrderHistory, ApiResponse } from '@/types'

interface TimelineEvent {
  id: string
  type: 'order' | 'return' | 'exchange' | 'status_change'
  title: string
  description: string
  date: string
}

export function CustomerDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [returns, setReturns] = useState<Return[]>([])
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [orderHistory, setOrderHistory] = useState<OrderHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('orders')

  const fetchData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const [customerRes, ordersRes, returnsRes, exchangesRes] = await Promise.allSettled([
        get<ApiResponse<Customer>>(`/customers/${id}`),
        get<ApiResponse<Order[]>>(`/customers/${id}/orders`),
        get<ApiResponse<Return[]>>(`/customers/${id}/returns`),
        get<ApiResponse<Exchange[]>>(`/customers/${id}/exchanges`),
      ])

      if (customerRes.status === 'fulfilled') {
        setCustomer(customerRes.value.data.data)
      } else {
        toast.error('Failed to load customer details')
        navigate('/customers')
        return
      }

      if (ordersRes.status === 'fulfilled') {
        const ordersData = ordersRes.value.data.data
        setOrders(Array.isArray(ordersData) ? ordersData : [])

        // Build timeline from orders
        const history: OrderHistory[] = []
        const timelineEvents: TimelineEvent[] = []

        for (const order of ordersData) {
          timelineEvents.push({
            id: `order-${order.id}`,
            type: 'order',
            title: `Order placed - ${order.productName}`,
            description: `Qty: ${order.quantity}, Price: ৳${order.price.toLocaleString()}`,
            date: order.createdAt,
          })

          try {
            const histRes = await get<ApiResponse<OrderHistory[]>>(`/orders/${order.id}/history`)
            const histData = histRes.data.data
            if (Array.isArray(histData)) {
              history.push(...histData)
              for (const h of histData) {
                timelineEvents.push({
                  id: `status-${h.id}`,
                  type: 'status_change',
                  title: `Status changed: ${h.oldStatus} → ${h.newStatus}`,
                  description: `Updated by ${h.updatedBy}`,
                  date: h.updatedAt,
                })
              }
            }
          } catch {
            // Ignore individual history fetch failures
          }
        }

        setOrderHistory(history)
      } else {
        setOrders([])
      }

      if (returnsRes.status === 'fulfilled') {
        const returnsData = returnsRes.value.data.data
        setReturns(Array.isArray(returnsData) ? returnsData : [])
      } else {
        setReturns([])
      }

      if (exchangesRes.status === 'fulfilled') {
        const exchangesData = exchangesRes.value.data.data
        setExchanges(Array.isArray(exchangesData) ? exchangesData : [])
      } else {
        setExchanges([])
      }
    } catch {
      toast.error('Failed to load customer data')
    } finally {
      setLoading(false)
    }
  }, [id, navigate])

/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchData()
  }, [fetchData])/* eslint-enable react-hooks/set-state-in-effect */


  const buildTimeline = (): TimelineEvent[] => {
    const events: TimelineEvent[] = []

    for (const order of orders) {
      events.push({
        id: `order-${order.id}`,
        type: 'order',
        title: `Order placed - ${order.productName}`,
        description: `Qty: ${order.quantity}, Price: ৳${order.price.toLocaleString()} (${order.status})`,
        date: order.createdAt,
      })
    }

    for (const ret of returns) {
      events.push({
        id: `return-${ret.id}`,
        type: 'return',
        title: `Return requested`,
        description: `Reason: ${ret.reason} (${ret.status})`,
        date: ret.createdAt,
      })
    }

    for (const exchange of exchanges) {
      events.push({
        id: `exchange-${exchange.id}`,
        type: 'exchange',
        title: `Exchange requested`,
        description: `Reason: ${exchange.reason} (${exchange.status})`,
        date: exchange.createdAt,
      })
    }

    for (const h of orderHistory) {
      events.push({
        id: `status-${h.id}`,
        type: 'status_change',
        title: `Status changed: ${h.oldStatus} → ${h.newStatus}`,
        description: `Updated by ${h.updatedBy}`,
        date: h.updatedAt,
      })
    }

    return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  const getTimelineIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'order':
        return <ShoppingCart className="h-4 w-4" />
      case 'return':
        return <RotateCcw className="h-4 w-4" />
      case 'exchange':
        return <RefreshCw className="h-4 w-4" />
      case 'status_change':
        return <Clock className="h-4 w-4" />
    }
  }

  const getTimelineColor = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'order':
        return 'bg-blue-100 text-blue-600'
      case 'return':
        return 'bg-red-100 text-red-600'
      case 'exchange':
        return 'bg-yellow-100 text-yellow-600'
      case 'status_change':
        return 'bg-gray-100 text-gray-600'
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Customer Detail"
          breadcrumbs={[
            { label: 'Customers', href: '/customers' },
            { label: 'Loading...' },
          ]}
        />
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!customer) return null

  return (
    <div className="space-y-6">
      <PageHeader
        title={customer.customerName}
        breadcrumbs={[
          { label: 'Customers', href: '/customers' },
          { label: customer.customerName },
        ]}
      />

      {/* Customer Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Customer Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Full Name</p>
              <p className="font-medium">{customer.customerName}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Phone className="h-3 w-3" /> Phone
              </p>
              <p className="font-medium">{customer.phone}</p>
            </div>
            {customer.secondaryPhone && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Phone className="h-3 w-3" /> Secondary Phone
                </p>
                <p className="font-medium">{customer.secondaryPhone}</p>
              </div>
            )}
            {customer.address && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Address
                </p>
                <p className="font-medium">{customer.address}</p>
              </div>
            )}
            {customer.district && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">District</p>
                <p className="font-medium">{customer.district}</p>
              </div>
            )}
            {customer.area && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Area</p>
                <p className="font-medium">{customer.area}</p>
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="font-medium">{formatDateTime(customer.createdAt)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Last Updated</p>
              <p className="font-medium">{formatDateTime(customer.updatedAt)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="orders">Orders ({orders.length})</TabsTrigger>
          <TabsTrigger value="returns">Returns ({returns.length})</TabsTrigger>
          <TabsTrigger value="exchanges">Exchanges ({exchanges.length})</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        {/* Orders Tab */}
        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle>Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {orders.length === 0 ? (
                <EmptyState
                  title="No orders"
                  description="This customer has no orders yet."
                  icon={ShoppingCart}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">ID</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Product</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Qty</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Price</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr
                          key={order.id}
                          className="border-b transition-colors hover:bg-muted/50 cursor-pointer"
                          onClick={() => navigate(`/orders/${order.id}`)}
                        >
                          <td className="px-4 py-3 font-mono text-xs">{order.id.slice(0, 8)}...</td>
                          <td className="px-4 py-3">{order.productName}</td>
                          <td className="px-4 py-3">{order.quantity}</td>
                          <td className="px-4 py-3">৳{order.price.toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={order.status} />
                          </td>
                          <td className="px-4 py-3">{formatDate(order.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Returns Tab */}
        <TabsContent value="returns">
          <Card>
            <CardHeader>
              <CardTitle>Returns</CardTitle>
            </CardHeader>
            <CardContent>
              {returns.length === 0 ? (
                <EmptyState
                  title="No returns"
                  description="This customer has no returns."
                  icon={RotateCcw}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">ID</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Order</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Reason</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Resolution</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {returns.map((ret) => (
                        <tr key={ret.id} className="border-b transition-colors hover:bg-muted/50">
                          <td className="px-4 py-3 font-mono text-xs">{ret.id.slice(0, 8)}...</td>
                          <td className="px-4 py-3 font-mono text-xs">{ret.orderId.slice(0, 8)}...</td>
                          <td className="px-4 py-3">{ret.reason}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={ret.status} />
                          </td>
                          <td className="px-4 py-3">{ret.resolution || '-'}</td>
                          <td className="px-4 py-3">{formatDate(ret.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Exchanges Tab */}
        <TabsContent value="exchanges">
          <Card>
            <CardHeader>
              <CardTitle>Exchanges</CardTitle>
            </CardHeader>
            <CardContent>
              {exchanges.length === 0 ? (
                <EmptyState
                  title="No exchanges"
                  description="This customer has no exchanges."
                  icon={RefreshCw}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">ID</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Order</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Reason</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Resolution</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exchanges.map((exchange) => (
                        <tr key={exchange.id} className="border-b transition-colors hover:bg-muted/50">
                          <td className="px-4 py-3 font-mono text-xs">{exchange.id.slice(0, 8)}...</td>
                          <td className="px-4 py-3 font-mono text-xs">{exchange.orderId.slice(0, 8)}...</td>
                          <td className="px-4 py-3">{exchange.reason}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={exchange.status} />
                          </td>
                          <td className="px-4 py-3">{exchange.resolution || '-'}</td>
                          <td className="px-4 py-3">{formatDate(exchange.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const timeline = buildTimeline()
                if (timeline.length === 0) {
                  return (
                    <EmptyState
                      title="No activity"
                      description="No events recorded for this customer yet."
                      icon={Clock}
                    />
                  )
                }
                return (
                  <div className="relative space-y-6">
                    <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border" />
                    {timeline.map((event) => (
                      <div key={event.id} className="relative flex gap-4">
                        <div className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${getTimelineColor(event.type)}`}>
                          {getTimelineIcon(event.type)}
                        </div>
                        <div className="flex-1 space-y-1 pt-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{event.title}</p>
                            <Badge variant="outline" className="text-xs capitalize">
                              {event.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{event.description}</p>
                          <p className="text-xs text-muted-foreground">{formatDateTime(event.date)}</p>
                        </div>
                        <Separator className="absolute -bottom-3 left-14 right-0" />
                      </div>
                    ))}
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
