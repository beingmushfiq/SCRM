import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  CheckCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { get, put } from '@/lib/api'
import type { Exchange, ApiResponse, PaginatedResponse } from '@/types'

const resolutionSchema = z.object({
  resolution: z.string().min(1, 'Resolution notes are required'),
})

type ResolutionFormData = z.infer<typeof resolutionSchema>

const EXCHANGE_STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'completed', label: 'Completed' },
]

const PLACEHOLDER_EXCHANGES: Exchange[] = [
  {
    id: 'EXC-001',
    orderId: 'ORD-002',
    reason: 'Wrong size received',
    createdBy: 'Customer',
    status: 'pending',
    resolution: '',
    createdAt: '2026-06-18T12:00:00Z',
    updatedAt: '2026-06-18T12:00:00Z',
  },
  {
    id: 'EXC-002',
    orderId: 'ORD-004',
    reason: 'Product color mismatch',
    createdBy: 'Customer',
    status: 'pending',
    resolution: '',
    createdAt: '2026-06-17T10:30:00Z',
    updatedAt: '2026-06-17T10:30:00Z',
  },
  {
    id: 'EXC-003',
    orderId: 'ORD-006',
    reason: 'Want to upgrade to Premium',
    createdBy: 'Agent 1',
    status: 'approved',
    resolution: 'Exchange approved. Customer will pay price difference.',
    createdAt: '2026-06-16T15:00:00Z',
    updatedAt: '2026-06-17T09:00:00Z',
  },
  {
    id: 'EXC-004',
    orderId: 'ORD-008',
    reason: 'Damaged during shipping',
    createdBy: 'Customer',
    status: 'rejected',
    resolution: 'Damage reported after 30-day window. Warranty claim needed.',
    createdAt: '2026-06-15T11:00:00Z',
    updatedAt: '2026-06-16T14:00:00Z',
  },
  {
    id: 'EXC-005',
    orderId: 'ORD-001',
    reason: 'Prefer different model',
    createdBy: 'Customer',
    status: 'completed',
    resolution: 'Exchanged with Model B. Price adjusted. Original collected.',
    createdAt: '2026-06-14T09:00:00Z',
    updatedAt: '2026-06-17T10:00:00Z',
  },
  {
    id: 'EXC-006',
    orderId: 'ORD-003',
    reason: 'Incorrect quantity delivered',
    createdBy: 'Agent 2',
    status: 'pending',
    resolution: '',
    createdAt: '2026-06-18T14:15:00Z',
    updatedAt: '2026-06-18T14:15:00Z',
  },
  {
    id: 'EXC-007',
    orderId: 'ORD-010',
    reason: 'Product has defect',
    createdBy: 'Customer',
    status: 'approved',
    resolution: 'Defect confirmed. Replacement unit dispatched.',
    createdAt: '2026-06-16T08:00:00Z',
    updatedAt: '2026-06-17T16:00:00Z',
  },
]

export function ExchangesList() {
  const [exchanges, setExchanges] = useState<Exchange[]>(PLACEHOLDER_EXCHANGES)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [resolutionDialogOpen, setResolutionDialogOpen] = useState(false)
  const [selectedExchange, setSelectedExchange] = useState<Exchange | null>(null)
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'complete'>('approve')
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{
    id: string
    status: string
    label: string
  } | null>(null)

  const form = useForm<ResolutionFormData>({
    resolver: zodResolver(resolutionSchema),
    defaultValues: { resolution: '' },
  })

  const fetchExchanges = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'all') params.status = statusFilter
      const res = await get<ApiResponse<PaginatedResponse<Exchange>>>('/exchanges', { params })
      setExchanges(res.data.data.data)
    } catch {
      // Use placeholder data
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchExchanges()
  }, [fetchExchanges])

  const filteredExchanges = exchanges.filter(
    (e) => statusFilter === 'all' || e.status === statusFilter,
  )

  const openResolutionDialog = (exchange: Exchange, action: 'approve' | 'reject' | 'complete') => {
    setSelectedExchange(exchange)
    setActionType(action)
    form.reset({ resolution: exchange.resolution || '' })
    setResolutionDialogOpen(true)
  }

  const handleResolutionSubmit = async (data: ResolutionFormData) => {
    if (!selectedExchange) return

    const statusMap = {
      approve: 'approved',
      reject: 'rejected',
      complete: 'completed',
    }

    try {
      await put(`/exchanges/${selectedExchange.id}`, {
        status: statusMap[actionType],
        resolution: data.resolution,
      })

      setExchanges((prev) =>
        prev.map((e) =>
          e.id === selectedExchange.id
            ? {
                ...e,
                status: statusMap[actionType],
                resolution: data.resolution,
                updatedAt: new Date().toISOString(),
              }
            : e,
        ),
      )
      toast.success(`Exchange ${statusMap[actionType]} successfully`)
      setResolutionDialogOpen(false)
      form.reset()
    } catch {
      toast.error('Failed to update exchange')
    }
  }

  const handleQuickStatusUpdate = async () => {
    if (!confirmAction) return

    try {
      await put(`/exchanges/${confirmAction.id}`, { status: confirmAction.status })

      setExchanges((prev) =>
        prev.map((e) =>
          e.id === confirmAction.id
            ? { ...e, status: confirmAction.status, updatedAt: new Date().toISOString() }
            : e,
        ),
      )
      toast.success(`Exchange ${confirmAction.status}`)
    } catch {
      toast.error('Failed to update exchange')
    }
    setConfirmDialogOpen(false)
    setConfirmAction(null)
  }

  const getActionButtons = (exchange: Exchange) => {
    switch (exchange.status) {
      case 'pending':
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-green-600"
              onClick={(e) => {
                e.stopPropagation()
                openResolutionDialog(exchange, 'approve')
              }}
            >
              <CheckCircle className="mr-1 h-3 w-3" />
              Approve
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-red-600"
              onClick={(e) => {
                e.stopPropagation()
                openResolutionDialog(exchange, 'reject')
              }}
            >
              <XCircle className="mr-1 h-3 w-3" />
              Reject
            </Button>
          </div>
        )
      case 'approved':
        return (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-blue-600"
            onClick={(e) => {
              e.stopPropagation()
              setConfirmAction({
                id: exchange.id,
                status: 'completed',
                label: 'complete this exchange',
              })
              setConfirmDialogOpen(true)
            }}
          >
            <RefreshCw className="mr-1 h-3 w-3" />
            Mark Complete
          </Button>
        )
      default:
        return null
    }
  }

  const columns = [
    {
      key: 'id',
      header: 'Exchange ID',
      render: (row: Record<string, unknown>) => {
        const e = row as unknown as Exchange
        return <span className="font-mono text-sm">{e.id}</span>
      },
    },
    {
      key: 'orderId',
      header: 'Order ID',
      render: (row: Record<string, unknown>) => {
        const e = row as unknown as Exchange
        return <span className="font-mono text-sm">{e.orderId}</span>
      },
    },
    {
      key: 'createdBy',
      header: 'Customer',
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (row: Record<string, unknown>) => {
        const e = row as unknown as Exchange
        return (
          <p className="max-w-[200px] truncate text-sm" title={e.reason}>
            {e.reason}
          </p>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Record<string, unknown>) => {
        const e = row as unknown as Exchange
        return <StatusBadge status={e.status} />
      },
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row: Record<string, unknown>) => {
        const e = row as unknown as Exchange
        return new Date(e.createdAt).toLocaleDateString()
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-[160px]',
      render: (row: Record<string, unknown>) => {
        const e = row as unknown as Exchange
        return (
          <div onClick={(e) => e.stopPropagation()}>{getActionButtons(e)}</div>
        )
      },
    },
  ]

  const statusCounts = {
    all: exchanges.length,
    pending: exchanges.filter((e) => e.status === 'pending').length,
    approved: exchanges.filter((e) => e.status === 'approved').length,
    rejected: exchanges.filter((e) => e.status === 'rejected').length,
    completed: exchanges.filter((e) => e.status === 'completed').length,
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exchange Management"
        description="Manage product exchanges and replacements"
      />

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {EXCHANGE_STATUS_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            variant={statusFilter === opt.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(opt.value)}
          >
            {opt.label}
            <span className="ml-1.5 rounded-full bg-primary-foreground/20 px-1.5 py-0.5 text-xs">
              {statusCounts[opt.value as keyof typeof statusCounts]}
            </span>
          </Button>
        ))}
      </div>

      {/* Exchanges Table */}
      <Card className="p-0 overflow-hidden">
        <DataTable
          columns={columns}
          data={filteredExchanges as unknown as Record<string, unknown>[]}
          loading={loading}
          searchable
          emptyMessage="No exchanges found"
        />
      </Card>

      {/* Resolution Dialog */}
      <Dialog open={resolutionDialogOpen} onOpenChange={setResolutionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' && 'Approve Exchange'}
              {actionType === 'reject' && 'Reject Exchange'}
              {actionType === 'complete' && 'Complete Exchange'}
            </DialogTitle>
            <DialogDescription>
              Exchange {selectedExchange?.id} for order {selectedExchange?.orderId}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleResolutionSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resolution">Resolution Notes</Label>
              <Textarea
                id="resolution"
                placeholder="Describe the resolution..."
                rows={4}
                {...form.register('resolution')}
              />
              {form.formState.errors.resolution && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.resolution.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setResolutionDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={actionType === 'reject' ? 'destructive' : 'default'}
              >
                {actionType === 'approve' && 'Approve'}
                {actionType === 'reject' && 'Reject'}
                {actionType === 'complete' && 'Mark Complete'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Confirm Dialog */}
      <ConfirmDialog
        open={confirmDialogOpen}
        onOpenChange={setConfirmDialogOpen}
        title="Confirm Action"
        description={`Are you sure you want to ${confirmAction?.label}?`}
        confirmLabel="Confirm"
        onConfirm={handleQuickStatusUpdate}
      />
    </div>
  )
}
