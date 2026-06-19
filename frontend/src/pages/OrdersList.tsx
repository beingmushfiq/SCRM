import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Eye, Pencil, Trash2, ScanLine } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { formatDate, formatCurrency } from '@/lib/utils'
import { get, post, del } from '@/lib/api'
import { ORDER_STATUSES } from '@/lib/constants'
import type { Order, Customer, ApiResponse, PaginatedResponse, OrderStatus, OrderSource } from '@/types'

export function OrdersList() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [sourceFilter, setSourceFilter] = useState<string>('all')

  // Status update dialog
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [updatingOrder, setUpdatingOrder] = useState<Order | null>(null)
  const [newStatus, setNewStatus] = useState<OrderStatus>('new')
  const [updating, setUpdating] = useState(false)

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Customer name cache
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({})

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, unknown> = { page, per_page: 20 }
      if (statusFilter && statusFilter !== 'all') params.status = statusFilter
      if (sourceFilter && sourceFilter !== 'all') params.source = sourceFilter

      const res = await get<ApiResponse<PaginatedResponse<Order>>>('/orders', { params })
      const ordersData = res.data.data.data
      setOrders(ordersData)
      setTotalPages(res.data.data.last_page)

      // Fetch customer names for orders
      const customerIds = [...new Set(ordersData.map((o) => o.customerId))]
      const names: Record<string, string> = {}
      await Promise.allSettled(
        customerIds.map(async (cid) => {
          try {
            const custRes = await get<ApiResponse<Customer>>(`/customers/${cid}`)
            names[cid] = custRes.data.data.customerName
          } catch {
            names[cid] = 'Unknown'
          }
        })
      )
      setCustomerNames(names)
    } catch {
      toast.error('Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, sourceFilter])

/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])/* eslint-enable react-hooks/set-state-in-effect */


/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setPage(1)
  }, [statusFilter, sourceFilter])/* eslint-enable react-hooks/set-state-in-effect */


  const openStatusDialog = (order: Order) => {
    setUpdatingOrder(order)
    setNewStatus(order.status)
    setStatusDialogOpen(true)
  }

  const handleStatusUpdate = async () => {
    if (!updatingOrder) return
    setUpdating(true)
    try {
      await post(`/orders/${updatingOrder.id}/status`, { status: newStatus })
      toast.success('Order status updated')
      setStatusDialogOpen(false)
      fetchOrders()
    } catch {
      toast.error('Failed to update order status')
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingOrder) return
    setDeleting(true)
    try {
      await del(`/orders/${deletingOrder.id}`)
      toast.success('Order deleted successfully')
      setDeleteDialogOpen(false)
      setDeletingOrder(null)
      fetchOrders()
    } catch {
      toast.error('Failed to delete order')
    } finally {
      setDeleting(false)
    }
  }

  const sources: { value: OrderSource; label: string }[] = [
    { value: 'manual', label: 'Manual' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'messenger', label: 'Messenger' },
    { value: 'website', label: 'Website' },
    { value: 'phone', label: 'Phone' },
  ]

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (row: Record<string, unknown>) => (
        <span className="font-mono text-xs">{(row.id as string).slice(0, 8)}...</span>
      ),
    },
    {
      key: 'customerId',
      header: 'Customer',
      render: (row: Record<string, unknown>) => (
        <span className="font-medium">{customerNames[row.customerId as string] || 'Loading...'}</span>
      ),
    },
    { key: 'productName', header: 'Product' },
    {
      key: 'quantity',
      header: 'Qty',
      className: 'text-center',
    },
    {
      key: 'price',
      header: 'Price',
      render: (row: Record<string, unknown>) => formatCurrency(row.price as number),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Record<string, unknown>) => <StatusBadge status={row.status as string} />,
    },
    {
      key: 'source',
      header: 'Source',
      render: (row: Record<string, unknown>) => (
        <span className="capitalize">{row.source as string}</span>
      ),
    },
    { key: 'assignedAgent', header: 'Agent' },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row: Record<string, unknown>) => formatDate(row.createdAt as string),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-[120px]',
      render: (row: Record<string, unknown>) => {
        const order = row as unknown as Order
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/orders/${order.id}`)
              }}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                openStatusDialog(order)
              }}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                setDeletingOrder(order)
                setDeleteDialogOpen(true)
              }}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        description="Manage all orders"
        action={{
          label: 'New Order',
          onClick: () => navigate('/orders/new'),
          icon: <Plus className="mr-2 h-4 w-4" />,
        }}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-[180px]">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  <span className="capitalize">{s}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-[180px]">
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Sources" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {sources.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate('/orders/extract')}
        >
          <ScanLine className="mr-2 h-4 w-4" />
          Extract Order
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={orders as unknown as Record<string, unknown>[]}
        loading={loading}
        emptyMessage="No orders found"
        onRowClick={(row) => {
          const order = row as unknown as Order
          navigate(`/orders/${order.id}`)
        }}
        pagination={{
          page,
          totalPages,
          onPageChange: setPage,
        }}
      />

      {/* Status Update Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Order Status</DialogTitle>
            <DialogDescription>
              Order #{updatingOrder?.id.slice(0, 8)}...
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={newStatus} onValueChange={(v) => setNewStatus(v as OrderStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ORDER_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      <span className="capitalize">{s}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Current:</span>
              <StatusBadge status={updatingOrder?.status || ''} />
              <span className="text-muted-foreground">→</span>
              <StatusBadge status={newStatus} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate} disabled={updating || newStatus === updatingOrder?.status}>
              {updating ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Order"
        description={`Are you sure you want to delete order #${deletingOrder?.id.slice(0, 8)}...? This action cannot be undone.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        onConfirm={handleDelete}
        variant="destructive"
      />
    </div>
  )
}
