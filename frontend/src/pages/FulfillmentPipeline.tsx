import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  ChevronRight,
  ChevronLeft,
  Package,
  Truck,
  CheckCircle2,
  Boxes,
  ClipboardCheck,
  ShoppingCart,
  Filter,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, put } from '@/lib/api'
import { getEcho } from '@/lib/echo'
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency } from '@/lib/utils'
import type { Order, OrderStatus, AssigneeOption, ApiResponse, PaginatedResponse } from '@/types'

const PIPELINE_STAGES: {
  status: OrderStatus
  label: string
  icon: React.ReactNode
  color: string
  bgColor: string
}[] = [
  { status: 'new', label: 'New', icon: <ShoppingCart className="h-4 w-4" />, color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-200' },
  { status: 'confirmed', label: 'Confirmed', icon: <ClipboardCheck className="h-4 w-4" />, color: 'text-emerald-600', bgColor: 'bg-emerald-50 border-emerald-200' },
  { status: 'processing', label: 'Processing', icon: <Boxes className="h-4 w-4" />, color: 'text-yellow-600', bgColor: 'bg-yellow-50 border-yellow-200' },
  { status: 'packed', label: 'Packed', icon: <Package className="h-4 w-4" />, color: 'text-orange-600', bgColor: 'bg-orange-50 border-orange-200' },
  { status: 'shipped', label: 'Shipped', icon: <Truck className="h-4 w-4" />, color: 'text-purple-600', bgColor: 'bg-purple-50 border-purple-200' },
  { status: 'delivered', label: 'Delivered', icon: <CheckCircle2 className="h-4 w-4" />, color: 'text-green-600', bgColor: 'bg-green-50 border-green-200' },
]

const STAGE_ORDER: OrderStatus[] = ['new', 'confirmed', 'processing', 'packed', 'shipped', 'delivered']

export function FulfillmentPipeline() {
  const user = useAuthStore((s) => s.user)
  const [orders, setOrders] = useState<Order[]>([])
  const [agents, setAgents] = useState<AssigneeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [agentFilter, setAgentFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = { per_page: 200 }
      if (agentFilter !== 'all') params.assigned_agent = agentFilter
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      const res = await get<ApiResponse<PaginatedResponse<Order>>>('/fulfillment', { params })
      setOrders(res.data.data.data || [])
    } catch {
      toast.error('Failed to load fulfillment pipeline')
      setOrders([])
    } finally {
      setLoading(false)
    }
  }, [agentFilter, dateFrom, dateTo])

  useEffect(() => {
    let active = true
    get<ApiResponse<AssigneeOption[]>>('/users/assignees')
      .then((res) => {
        if (active) setAgents(res.data.data.filter((u) => u.role === 'agent' || u.role === 'admin'))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const params: Record<string, string | number> = { per_page: 200 }
    if (agentFilter !== 'all') params.assigned_agent = agentFilter
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    get<ApiResponse<PaginatedResponse<Order>>>('/fulfillment', { params })
      .then((res) => {
        if (active) setOrders(res.data.data.data || [])
      })
      .catch(() => {
        if (active) {
          toast.error('Failed to load fulfillment pipeline')
          setOrders([])
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [agentFilter, dateFrom, dateTo])

  // Real-time Reverb updates for stage changes
  useEffect(() => {
    const echo = getEcho()
    const tenantId = user?.tenant_id
    if (!echo || !tenantId) return

    const channel = echo.private(`tenant.${tenantId}.orders`)
    channel.listen('.order.status_changed', (event: { order_id: number; new_status: OrderStatus }) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === event.order_id ? { ...o, status: event.new_status } : o)),
      )
    })

    return () => {
      echo.leave(`tenant.${tenantId}.orders`)
    }
  }, [user?.tenant_id])

  const ordersByStage = useMemo(() => {
    const grouped: Record<string, Order[]> = {}
    STAGE_ORDER.forEach((status) => {
      grouped[status] = orders.filter((o) => o.status === status)
    })
    return grouped
  }, [orders])

  const moveOrder = async (orderId: number, direction: 'forward' | 'backward') => {
    const order = orders.find((o) => o.id === orderId)
    if (!order) return

    const currentIndex = STAGE_ORDER.indexOf(order.status)
    const newIndex = direction === 'forward'
      ? Math.min(currentIndex + 1, STAGE_ORDER.length - 1)
      : Math.max(currentIndex - 1, 0)

    if (newIndex === currentIndex) return
    const newStatus = STAGE_ORDER[newIndex]

    try {
      await put(`/fulfillment/orders/${orderId}/status`, { status: newStatus })
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)),
      )
      setSelectedOrder((prev) => (prev?.id === orderId ? { ...prev, status: newStatus } : prev))
      toast.success(`Order #${orderId} moved to ${newStatus}`)
    } catch {
      toast.error('Failed to update order status')
    }
  }

  const getStageConfig = (status: OrderStatus) =>
    PIPELINE_STAGES.find((s) => s.status === status) || PIPELINE_STAGES[0]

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
        title="Fulfillment Pipeline"
        description="Live Kanban board synchronized across fulfillment staff"
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <Label>Agent</Label>
              <Select value={agentFilter} onValueChange={setAgentFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Agents" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Agents</SelectItem>
                  {agents.map((a) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="dateFrom">From</Label>
              <Input id="dateFrom" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-[160px]" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dateTo">To</Label>
              <Input id="dateTo" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-[160px]" />
            </div>
            <Button variant="outline" onClick={() => void fetchOrders()}>
              <Filter className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4" style={{ minWidth: `${PIPELINE_STAGES.length * 270}px` }}>
          {PIPELINE_STAGES.map((stage) => {
            const stageOrders = ordersByStage[stage.status] || []
            return (
              <div key={stage.status} className="min-w-[260px] flex-1">
                <div className={`rounded-lg border ${stage.bgColor} p-3`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={stage.color}>{stage.icon}</span>
                      <h3 className="text-sm font-semibold">{stage.label}</h3>
                    </div>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {stageOrders.length}
                    </span>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {stageOrders.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                      No orders
                    </div>
                  ) : (
                    stageOrders.map((order) => {
                      const stageIndex = STAGE_ORDER.indexOf(order.status)
                      return (
                        <Card
                          key={order.id}
                          className="cursor-pointer transition-shadow hover:shadow-md"
                          onClick={() => {
                            setSelectedOrder(order)
                            setDetailDialogOpen(true)
                          }}
                        >
                          <CardContent className="space-y-2 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-medium text-muted-foreground">
                                #{order.id}
                              </span>
                              {order.risk_level && ['high', 'critical'].includes(order.risk_level) ? (
                                <Badge variant="destructive" className="gap-1 text-[10px]">
                                  <ShieldAlert className="h-3 w-3" />
                                  {order.risk_score ?? 0}
                                </Badge>
                              ) : (
                                <StatusBadge status={order.status} />
                              )}
                            </div>
                            <p className="truncate text-sm font-medium">{order.product_name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {order.customer?.customer_name ?? `Customer #${order.customer_id}`}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Qty: {order.quantity} · {formatCurrency(Number(order.price))}
                            </p>
                            <div className="flex items-center gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                disabled={stageIndex === 0}
                                onClick={() => void moveOrder(order.id, 'backward')}
                              >
                                <ChevronLeft className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                disabled={stageIndex === STAGE_ORDER.length - 1}
                                onClick={() => void moveOrder(order.id, 'forward')}
                              >
                                <ChevronRight className="h-3 w-3" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Order #{selectedOrder?.id}</DialogTitle>
            <DialogDescription>{selectedOrder?.product_name}</DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Customer</p>
                  <p>{selectedOrder.customer?.customer_name ?? `#${selectedOrder.customer_id}`}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Phone</p>
                  <p>{selectedOrder.customer?.phone ?? '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Quantity</p>
                  <p>{selectedOrder.quantity}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Price</p>
                  <p>{formatCurrency(Number(selectedOrder.price))}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Status</p>
                  <StatusBadge status={selectedOrder.status} />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Source</p>
                  <p className="capitalize">{selectedOrder.source}</p>
                </div>
              </div>
              {selectedOrder.order_notes && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Notes</p>
                  <p className="text-sm text-muted-foreground">{selectedOrder.order_notes}</p>
                </div>
              )}
              <div className="flex items-center gap-2 pt-2">
                {(() => {
                  const idx = STAGE_ORDER.indexOf(selectedOrder.status)
                  return (
                    <>
                      {idx > 0 && (
                        <Button variant="outline" size="sm" onClick={() => void moveOrder(selectedOrder.id, 'backward')}>
                          <ChevronLeft className="mr-1 h-3 w-3" />
                          {getStageConfig(STAGE_ORDER[idx - 1]).label}
                        </Button>
                      )}
                      {idx < STAGE_ORDER.length - 1 && (
                        <Button size="sm" onClick={() => void moveOrder(selectedOrder.id, 'forward')}>
                          {getStageConfig(STAGE_ORDER[idx + 1]).label}
                          <ChevronRight className="ml-1 h-3 w-3" />
                        </Button>
                      )}
                    </>
                  )
                })()}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
