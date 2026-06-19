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
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import type { Order, OrderStatus, ApiResponse, PaginatedResponse } from '@/types'

const PIPELINE_STAGES: {
  status: OrderStatus
  label: string
  icon: React.ReactNode
  color: string
  bgColor: string
}[] = [
  {
    status: 'new',
    label: 'New',
    icon: <ShoppingCart className="h-4 w-4" />,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50 border-blue-200',
  },
  {
    status: 'confirmed',
    label: 'Confirmed',
    icon: <ClipboardCheck className="h-4 w-4" />,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50 border-emerald-200',
  },
  {
    status: 'processing',
    label: 'Processing',
    icon: <Boxes className="h-4 w-4" />,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50 border-yellow-200',
  },
  {
    status: 'packed',
    label: 'Packed',
    icon: <Package className="h-4 w-4" />,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 border-orange-200',
  },
  {
    status: 'shipped',
    label: 'Shipped',
    icon: <Truck className="h-4 w-4" />,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50 border-purple-200',
  },
  {
    status: 'delivered',
    label: 'Delivered',
    icon: <CheckCircle2 className="h-4 w-4" />,
    color: 'text-green-600',
    bgColor: 'bg-green-50 border-green-200',
  },
]

const STAGE_ORDER: OrderStatus[] = [
  'new',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
]

const PLACEHOLDER_ORDERS: Order[] = [
  {
    id: 'ORD-001',
    customerId: 'c1',
    productName: 'Premium Package',
    quantity: 2,
    price: 4500,
    orderNotes: 'Customer requested express delivery',
    status: 'new',
    assignedAgent: 'Agent 1',
    assignedFulfillment: 'user-3',
    source: 'phone',
    createdAt: '2026-06-19T09:00:00Z',
    updatedAt: '2026-06-19T09:00:00Z',
  },
  {
    id: 'ORD-002',
    customerId: 'c2',
    productName: 'Basic Package',
    quantity: 1,
    price: 1500,
    orderNotes: '',
    status: 'new',
    assignedAgent: 'Agent 2',
    assignedFulfillment: '',
    source: 'facebook',
    createdAt: '2026-06-19T08:30:00Z',
    updatedAt: '2026-06-19T08:30:00Z',
  },
  {
    id: 'ORD-003',
    customerId: 'c3',
    productName: 'Standard Package',
    quantity: 3,
    price: 3000,
    orderNotes: 'Gift wrapping requested',
    status: 'confirmed',
    assignedAgent: 'Agent 1',
    assignedFulfillment: 'user-3',
    source: 'messenger',
    createdAt: '2026-06-18T14:00:00Z',
    updatedAt: '2026-06-19T10:00:00Z',
  },
  {
    id: 'ORD-004',
    customerId: 'c4',
    productName: 'Enterprise Package',
    quantity: 1,
    price: 12000,
    orderNotes: 'Bulk order - contact before shipping',
    status: 'confirmed',
    assignedAgent: 'Agent 3',
    assignedFulfillment: 'user-3',
    source: 'phone',
    createdAt: '2026-06-18T11:00:00Z',
    updatedAt: '2026-06-19T09:30:00Z',
  },
  {
    id: 'ORD-005',
    customerId: 'c5',
    productName: 'Premium Package',
    quantity: 1,
    price: 2250,
    orderNotes: '',
    status: 'processing',
    assignedAgent: 'Agent 2',
    assignedFulfillment: 'user-3',
    source: 'website',
    createdAt: '2026-06-17T16:00:00Z',
    updatedAt: '2026-06-19T08:00:00Z',
  },
  {
    id: 'ORD-006',
    customerId: 'c6',
    productName: 'Basic Package',
    quantity: 5,
    price: 7500,
    orderNotes: 'Deliver to warehouse',
    status: 'processing',
    assignedAgent: 'Agent 1',
    assignedFulfillment: 'user-3',
    source: 'phone',
    createdAt: '2026-06-17T10:00:00Z',
    updatedAt: '2026-06-19T07:30:00Z',
  },
  {
    id: 'ORD-007',
    customerId: 'c7',
    productName: 'Standard Package',
    quantity: 2,
    price: 2000,
    orderNotes: '',
    status: 'packed',
    assignedAgent: 'Agent 3',
    assignedFulfillment: 'user-4',
    source: 'whatsapp',
    createdAt: '2026-06-16T09:00:00Z',
    updatedAt: '2026-06-18T16:00:00Z',
  },
  {
    id: 'ORD-008',
    customerId: 'c8',
    productName: 'Premium Package',
    quantity: 1,
    price: 2250,
    orderNotes: 'Leave at security desk',
    status: 'shipped',
    assignedAgent: 'Agent 1',
    assignedFulfillment: 'user-3',
    source: 'phone',
    createdAt: '2026-06-15T12:00:00Z',
    updatedAt: '2026-06-18T14:00:00Z',
  },
  {
    id: 'ORD-009',
    customerId: 'c9',
    productName: 'Enterprise Package',
    quantity: 2,
    price: 24000,
    orderNotes: 'Installation required',
    status: 'delivered',
    assignedAgent: 'Agent 2',
    assignedFulfillment: 'user-3',
    source: 'website',
    createdAt: '2026-06-14T08:00:00Z',
    updatedAt: '2026-06-18T12:00:00Z',
  },
  {
    id: 'ORD-010',
    customerId: 'c10',
    productName: 'Basic Package',
    quantity: 1,
    price: 1500,
    orderNotes: '',
    status: 'delivered',
    assignedAgent: 'Agent 3',
    assignedFulfillment: 'user-4',
    source: 'facebook',
    createdAt: '2026-06-13T15:00:00Z',
    updatedAt: '2026-06-17T11:00:00Z',
  },
]

const AGENT_OPTIONS = [
  { value: 'all', label: 'All Agents' },
  { value: 'Agent 1', label: 'Agent 1' },
  { value: 'Agent 2', label: 'Agent 2' },
  { value: 'Agent 3', label: 'Agent 3' },
]

export function FulfillmentPipeline() {
  const [orders, setOrders] = useState<Order[]>(PLACEHOLDER_ORDERS)
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [agentFilter, setAgentFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (agentFilter !== 'all') params.agent = agentFilter
      if (dateFrom) params.from = dateFrom
      if (dateTo) params.to = dateTo
      const res = await get<ApiResponse<PaginatedResponse<Order>>>('/orders', { params })
      setOrders(res.data.data.data)
    } catch {
      // Use placeholder data
    } finally {
      setLoading(false)
    }
  }, [agentFilter, dateFrom, dateTo])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOrders()
  }, [fetchOrders])

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesAgent = agentFilter === 'all' || order.assignedAgent === agentFilter
      return matchesAgent
    })
  }, [orders, agentFilter])

  const ordersByStage = useMemo(() => {
    const grouped: Record<string, Order[]> = {}
    STAGE_ORDER.forEach((status) => {
      grouped[status] = filteredOrders.filter((o) => o.status === status)
    })
    return grouped
  }, [filteredOrders])

  const moveOrder = async (orderId: string, direction: 'forward' | 'backward') => {
    const order = orders.find((o) => o.id === orderId)
    if (!order) return

    const currentIndex = STAGE_ORDER.indexOf(order.status)
    let newIndex: number

    if (direction === 'forward') {
      newIndex = Math.min(currentIndex + 1, STAGE_ORDER.length - 1)
    } else {
      newIndex = Math.max(currentIndex - 1, 0)
    }

    if (newIndex === currentIndex) return

    const newStatus = STAGE_ORDER[newIndex]

    try {
      await put(`/orders/${orderId}`, { status: newStatus })
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: newStatus, updatedAt: new Date().toISOString() } : o,
        ),
      )
      toast.success(`Order moved to ${newStatus}`)
    } catch {
      toast.error('Failed to update order status')
    }
  }

  const getStageConfig = (status: OrderStatus) => {
    return PIPELINE_STAGES.find((s) => s.status === status) || PIPELINE_STAGES[0]
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 0,
    }).format(amount)
  }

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
        description="Track and manage order fulfillment"
      />

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <Label htmlFor="agentFilter">Agent</Label>
              <Select value={agentFilter} onValueChange={setAgentFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by agent" />
                </SelectTrigger>
                <SelectContent>
                  {AGENT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
            <Button variant="outline" onClick={fetchOrders}>
              <Filter className="mr-2 h-4 w-4" />
              Apply
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Kanban Board */}
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4" style={{ minWidth: `${PIPELINE_STAGES.length * 280}px` }}>
          {PIPELINE_STAGES.map((stage) => {
            const stageOrders = ordersByStage[stage.status] || []
            return (
              <div key={stage.status} className="flex-1 min-w-[260px]">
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
                          <CardContent className="p-3">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-mono font-medium text-muted-foreground">
                                  {order.id}
                                </span>
                                <StatusBadge status={order.status} />
                              </div>
                              <p className="text-sm font-medium truncate">
                                {order.productName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Qty: {order.quantity} &middot; {formatCurrency(order.price)}
                              </p>

                              {/* Move buttons */}
                              <div className="flex items-center gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={stageIndex === 0}
                                  onClick={() => moveOrder(order.id, 'backward')}
                                >
                                  <ChevronLeft className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={stageIndex === STAGE_ORDER.length - 1}
                                  onClick={() => moveOrder(order.id, 'forward')}
                                >
                                  <ChevronRight className="h-3 w-3" />
                                </Button>
                              </div>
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

      {/* Order Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>{selectedOrder?.id}</DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Product</p>
                  <p className="text-sm">{selectedOrder.productName}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Quantity</p>
                  <p className="text-sm">{selectedOrder.quantity}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Price</p>
                  <p className="text-sm">{formatCurrency(selectedOrder.price)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Status</p>
                  <StatusBadge status={selectedOrder.status} />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Source</p>
                  <p className="text-sm capitalize">{selectedOrder.source}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Agent</p>
                  <p className="text-sm">{selectedOrder.assignedAgent}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Created</p>
                  <p className="text-sm">
                    {new Date(selectedOrder.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Updated</p>
                  <p className="text-sm">
                    {new Date(selectedOrder.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {selectedOrder.orderNotes && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Notes</p>
                  <p className="text-sm text-muted-foreground">{selectedOrder.orderNotes}</p>
                </div>
              )}

              {/* Quick Move Actions */}
              <div className="flex items-center gap-2 pt-2" onClick={(e) => e.stopPropagation()}>
                {(() => {
                  const idx = STAGE_ORDER.indexOf(selectedOrder.status)
                  return (
                    <>
                      {idx > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            moveOrder(selectedOrder.id, 'backward')
                            setSelectedOrder({
                              ...selectedOrder,
                              status: STAGE_ORDER[idx - 1],
                            })
                          }}
                        >
                          <ChevronLeft className="mr-1 h-3 w-3" />
                          Move to {getStageConfig(STAGE_ORDER[idx - 1]).label}
                        </Button>
                      )}
                      {idx < STAGE_ORDER.length - 1 && (
                        <Button
                          size="sm"
                          onClick={() => {
                            moveOrder(selectedOrder.id, 'forward')
                            setSelectedOrder({
                              ...selectedOrder,
                              status: STAGE_ORDER[idx + 1],
                            })
                          }}
                        >
                          Move to {getStageConfig(STAGE_ORDER[idx + 1]).label}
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
            <Button variant="outline" onClick={() => setDetailDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
