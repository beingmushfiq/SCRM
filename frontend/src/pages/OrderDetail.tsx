import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Clock,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  RotateCcw,
  RefreshCw,
  User,
  FileText,
  ArrowRight,
  Download,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { formatDateTime, formatCurrency } from '@/lib/utils'
import api, { get, post, put } from '@/lib/api'

import type { Order, Customer, OrderHistory, ApiResponse, OrderStatus, Shipment, Payment } from '@/types'

// Define valid next statuses for each status
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'hold', 'cancelled'],
  processing: ['packed', 'hold', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['returned', 'exchanged'],
  hold: ['processing', 'cancelled'],
  cancelled: [],
  returned: [],
  exchanged: [],
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  new: <Package className="h-4 w-4" />,
  confirmed: <CheckCircle className="h-4 w-4" />,
  processing: <Clock className="h-4 w-4" />,
  packed: <Package className="h-4 w-4" />,
  shipped: <Truck className="h-4 w-4" />,
  delivered: <CheckCircle className="h-4 w-4" />,
  hold: <Clock className="h-4 w-4" />,
  cancelled: <XCircle className="h-4 w-4" />,
  returned: <RotateCcw className="h-4 w-4" />,
  exchanged: <RefreshCw className="h-4 w-4" />,
}

export function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order | null>(null)
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [history, setHistory] = useState<OrderHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [notes, setNotes] = useState('')

  // Status update dialog
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [new_status, setNewStatus] = useState<OrderStatus>('new')
  const [updating, setUpdating] = useState(false)

  const fetchData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const orderRes = await get<ApiResponse<Order>>(`/orders/${id}`)
      const orderData = orderRes.data.data
      setOrder(orderData)
      setNotes(orderData.order_notes || '')

      // Fetch customer
      try {
        const custRes = await get<ApiResponse<Customer>>(
          `/customers/${orderData.customer_id}`
        )
        setCustomer(custRes.data.data)
      } catch {
        // Customer fetch failed
      }

      // Fetch order history
      try {
        const histRes = await get<ApiResponse<OrderHistory[]>>(
          `/orders/${id}/history`
        )
        const histData = histRes.data.data
        setHistory(Array.isArray(histData) ? histData : [])
      } catch {
        // History fetch failed
      }
    } catch {
      toast.error('Failed to load order details')
      navigate('/orders')
    } finally {
      setLoading(false)
    }
  }, [id, navigate])

/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchData()
  }, [fetchData])/* eslint-enable react-hooks/set-state-in-effect */


  const handleStatusUpdate = async () => {
    if (!order || new_status === order.status) return
    setUpdating(true)
    try {
      await put(`/orders/${order.id}/status`, { status: new_status })
      toast.success('Order status updated')
      setStatusDialogOpen(false)
      fetchData()
    } catch {
      toast.error('Failed to update order status')
    } finally {
      setUpdating(false)
    }
  }

  const handleNotesUpdate = async () => {
    if (!order) return
    try {
      await put(`/orders/${order.id}`, { order_notes: notes })
      toast.success('Notes updated')
      setOrder({ ...order, order_notes: notes })
    } catch {
      toast.error('Failed to update notes')
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Order Detail"
          breadcrumbs={[
            { label: 'Orders', href: '/orders' },
            { label: 'Loading...' },
          ]}
        />
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!order) return null

  const validNext = order ? VALID_TRANSITIONS[order.status] : []

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order #${order.id}`}
        breadcrumbs={[
          { label: 'Orders', href: '/orders' },
          { label: `Order #${order.id}` },
        ]}
      />

      {/* Phase 3 Logistics & Payment Quick Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {(['steadfast', 'pathao', 'redx'] as const).map((courier) => (
          <Button
            key={courier}
            size="sm"
            variant="outline"
            onClick={async () => {
              try {
                const res = await post<ApiResponse<Shipment>>(`/orders/${order.id}/ship`, { provider: courier })
                toast.success(`Shipped via ${courier}: ${res.data.data.tracking_code}`)
                void fetchData()
              } catch {
                toast.error(`Failed to book ${courier}`)
              }
            }}
          >
            <Truck className="mr-1.5 h-3.5 w-3.5" /> Ship ({courier})
          </Button>
        ))}
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            try {
              const res = await api.get(`/orders/${order.id}/label`, { responseType: 'blob' })
              const url = window.URL.createObjectURL(new Blob([res.data]))
              const a = document.createElement('a')
              a.href = url
              a.download = `shipping-label-order-${order.id}.pdf`
              document.body.appendChild(a)
              a.click()
              a.remove()
              window.URL.revokeObjectURL(url)
            } catch {
              toast.error('Failed to download shipping label')
            }
          }}
        >
          <Download className="mr-1.5 h-3.5 w-3.5" /> Label (PDF)
        </Button>
        {(['bkash', 'nagad', 'sslcommerz'] as const).map((gw) => (
          <Button
            key={gw}
            size="sm"
            variant="secondary"
            onClick={async () => {
              try {
                const res = await post<ApiResponse<Payment>>(`/orders/${order.id}/payment-link`, { provider: gw })
                toast.success(`${gw.toUpperCase()} link created (${res.data.data.transaction_id})`)
              } catch {
                toast.error(`Failed to create ${gw} link`)
              }
            }}
          >
            <Wallet className="mr-1.5 h-3.5 w-3.5" /> {gw.toUpperCase()} Link
          </Button>
        ))}
      </div>

      {/* Order Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Information
            </span>
            <StatusBadge status={order.status} />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Customer */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <User className="h-3 w-3" /> Customer
              </p>
              <p className="font-medium">
                {customer ? (
                  <button
                    className="text-primary hover:underline"
                    onClick={() => navigate(`/customers/${customer.id}`)}
                  >
                    {customer.customer_name}
                  </button>
                ) : (
                  'Loading...'
                )}
              </p>
              {customer && (
                <p className="text-xs text-muted-foreground">{customer.phone}</p>
              )}
            </div>

            {/* Product */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Product</p>
              <p className="font-medium">{order.product_name}</p>
            </div>

            {/* Quantity */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Quantity</p>
              <p className="font-medium">{order.quantity}</p>
            </div>

            {/* Price */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Price</p>
              <p className="font-medium">{formatCurrency(order.price)}</p>
            </div>

            {/* Total */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="font-bold text-lg">
                {formatCurrency(order.price * order.quantity)}
              </p>
            </div>

            {/* Source */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Source</p>
              <p className="font-medium capitalize">{order.source}</p>
            </div>

            {/* Agent */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Assigned Agent</p>
              <p className="font-medium">{order.assigned_agent || 'Unassigned'}</p>
            </div>

            {/* Fulfillment */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Fulfillment</p>
              <p className="font-medium">{order.assigned_fulfillment || 'Unassigned'}</p>
            </div>

            {/* Dates */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="font-medium">{formatDateTime(order.created_at)}</p>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Last Updated</p>
              <p className="font-medium">{formatDateTime(order.updated_at)}</p>
            </div>
          </div>

          {/* Status Update Buttons */}
          {validNext.length > 0 && (
            <>
              <Separator className="my-6" />
              <div className="space-y-3">
                <p className="text-sm font-medium">Quick Actions</p>
                <div className="flex flex-wrap gap-2">
                  {validNext.map((status) => (
                    <Button
                      key={status}
                      variant={
                        status === 'cancelled' || status === 'returned'
                          ? 'destructive'
                          : 'outline'
                      }
                      size="sm"
                      onClick={() => {
                        setNewStatus(status)
                        setStatusDialogOpen(true)
                      }}
                    >
                      {STATUS_ICONS[status]}
                      <span className="ml-1 capitalize">{status}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Status History Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Status History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-4">
              No status changes recorded yet.
            </p>
          ) : (
            <div className="relative space-y-4">
              <div className="absolute left-[15px] top-2 bottom-2 w-px bg-border" />
              {history.map((item) => (
                <div key={item.id} className="relative flex gap-4">
                  <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    {STATUS_ICONS[item.new_status] || <ArrowRight className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 space-y-1 pt-0.5">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">
                        {item.old_status}
                      </Badge>
                      <span className="text-muted-foreground">→</span>
                      <StatusBadge status={item.new_status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      By {item.updated_by} • {formatDateTime(item.updated_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notes Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Notes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Add notes about this order..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[100px]"
          />
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={handleNotesUpdate}>
              Save Notes
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Status Update Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Order Status</DialogTitle>
            <DialogDescription>
              Change the status of this order.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>New Status</Label>
              <Select
                value={new_status}
                onValueChange={(v) => setNewStatus(v as OrderStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {validNext.map((s) => (
                    <SelectItem key={s} value={s}>
                      <span className="capitalize">{s}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Current:</span>
              <StatusBadge status={order.status} />
              <span className="text-muted-foreground">→</span>
              <StatusBadge status={new_status} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate} disabled={updating}>
              {updating ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
