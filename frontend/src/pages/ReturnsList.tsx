import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  CheckCircle,
  XCircle,
  RotateCcw,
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
import type { Return, ApiResponse, PaginatedResponse } from '@/types'

const resolutionSchema = z.object({
  resolution: z.string().min(1, 'Resolution notes are required'),
})

type ResolutionFormData = z.infer<typeof resolutionSchema>

const RETURN_STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'completed', label: 'Completed' },
]

const PLACEHOLDER_RETURNS: Return[] = [
  {
    id: 'RET-001',
    orderId: 'ORD-005',
    reason: 'Product arrived damaged',
    createdBy: 'Customer',
    status: 'pending',
    resolution: '',
    createdAt: '2026-06-18T10:00:00Z',
    updatedAt: '2026-06-18T10:00:00Z',
  },
  {
    id: 'RET-002',
    orderId: 'ORD-003',
    reason: 'Wrong product delivered',
    createdBy: 'Agent 1',
    status: 'pending',
    resolution: '',
    createdAt: '2026-06-17T14:30:00Z',
    updatedAt: '2026-06-17T14:30:00Z',
  },
  {
    id: 'RET-003',
    orderId: 'ORD-001',
    reason: 'Customer changed mind',
    createdBy: 'Customer',
    status: 'approved',
    resolution: 'Full refund approved. Customer will return item via pickup.',
    createdAt: '2026-06-16T09:00:00Z',
    updatedAt: '2026-06-17T11:00:00Z',
  },
  {
    id: 'RET-004',
    orderId: 'ORD-007',
    reason: 'Missing items in package',
    createdBy: 'Customer',
    status: 'rejected',
    resolution: 'Package verified at warehouse. All items accounted for.',
    createdAt: '2026-06-15T16:00:00Z',
    updatedAt: '2026-06-16T10:00:00Z',
  },
  {
    id: 'RET-005',
    orderId: 'ORD-009',
    reason: 'Product not as described',
    createdBy: 'Agent 2',
    status: 'completed',
    resolution: 'Replacement sent. Original item collected.',
    createdAt: '2026-06-14T08:00:00Z',
    updatedAt: '2026-06-16T12:00:00Z',
  },
  {
    id: 'RET-006',
    orderId: 'ORD-010',
    reason: 'Late delivery',
    createdBy: 'Customer',
    status: 'pending',
    resolution: '',
    createdAt: '2026-06-18T11:30:00Z',
    updatedAt: '2026-06-18T11:30:00Z',
  },
]

export function ReturnsList() {
  const [returns, setReturns] = useState<Return[]>(PLACEHOLDER_RETURNS)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [resolutionDialogOpen, setResolutionDialogOpen] = useState(false)
  const [selectedReturn, setSelectedReturn] = useState<Return | null>(null)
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

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'all') params.status = statusFilter
      const res = await get<ApiResponse<PaginatedResponse<Return>>>('/returns', { params })
      setReturns(res.data.data.data)
    } catch {
      // Use placeholder data
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchReturns()
  }, [fetchReturns])

  const filteredReturns = returns.filter(
    (r) => statusFilter === 'all' || r.status === statusFilter,
  )

  const openResolutionDialog = (returnItem: Return, action: 'approve' | 'reject' | 'complete') => {
    setSelectedReturn(returnItem)
    setActionType(action)
    form.reset({ resolution: returnItem.resolution || '' })
    setResolutionDialogOpen(true)
  }

  const handleResolutionSubmit = async (data: ResolutionFormData) => {
    if (!selectedReturn) return

    const statusMap = {
      approve: 'approved',
      reject: 'rejected',
      complete: 'completed',
    }

    try {
      await put(`/returns/${selectedReturn.id}`, {
        status: statusMap[actionType],
        resolution: data.resolution,
      })

      setReturns((prev) =>
        prev.map((r) =>
          r.id === selectedReturn.id
            ? {
                ...r,
                status: statusMap[actionType],
                resolution: data.resolution,
                updatedAt: new Date().toISOString(),
              }
            : r,
        ),
      )
      toast.success(`Return ${statusMap[actionType]} successfully`)
      setResolutionDialogOpen(false)
      form.reset()
    } catch {
      toast.error('Failed to update return')
    }
  }

  const handleQuickStatusUpdate = async () => {
    if (!confirmAction) return

    try {
      await put(`/returns/${confirmAction.id}`, { status: confirmAction.status })

      setReturns((prev) =>
        prev.map((r) =>
          r.id === confirmAction.id
            ? { ...r, status: confirmAction.status, updatedAt: new Date().toISOString() }
            : r,
        ),
      )
      toast.success(`Return ${confirmAction.status}`)
    } catch {
      toast.error('Failed to update return')
    }
    setConfirmDialogOpen(false)
    setConfirmAction(null)
  }

  const getActionButtons = (returnItem: Return) => {
    switch (returnItem.status) {
      case 'pending':
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-green-600"
              onClick={(e) => {
                e.stopPropagation()
                openResolutionDialog(returnItem, 'approve')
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
                openResolutionDialog(returnItem, 'reject')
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
                id: returnItem.id,
                status: 'completed',
                label: 'complete this return',
              })
              setConfirmDialogOpen(true)
            }}
          >
            <RotateCcw className="mr-1 h-3 w-3" />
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
      header: 'Return ID',
      render: (row: Record<string, unknown>) => {
        const r = row as unknown as Return
        return <span className="font-mono text-sm">{r.id}</span>
      },
    },
    {
      key: 'orderId',
      header: 'Order ID',
      render: (row: Record<string, unknown>) => {
        const r = row as unknown as Return
        return <span className="font-mono text-sm">{r.orderId}</span>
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
        const r = row as unknown as Return
        return (
          <p className="max-w-[200px] truncate text-sm" title={r.reason}>
            {r.reason}
          </p>
        )
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Record<string, unknown>) => {
        const r = row as unknown as Return
        return <StatusBadge status={r.status} />
      },
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row: Record<string, unknown>) => {
        const r = row as unknown as Return
        return new Date(r.createdAt).toLocaleDateString()
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-[160px]',
      render: (row: Record<string, unknown>) => {
        const r = row as unknown as Return
        return (
          <div onClick={(e) => e.stopPropagation()}>{getActionButtons(r)}</div>
        )
      },
    },
  ]

  const statusCounts = {
    all: returns.length,
    pending: returns.filter((r) => r.status === 'pending').length,
    approved: returns.filter((r) => r.status === 'approved').length,
    rejected: returns.filter((r) => r.status === 'rejected').length,
    completed: returns.filter((r) => r.status === 'completed').length,
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Returns Management"
        description="Manage product returns and refunds"
      />

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {RETURN_STATUS_OPTIONS.map((opt) => (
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

      {/* Returns Table */}
      <Card className="p-0 overflow-hidden">
        <DataTable
          columns={columns}
          data={filteredReturns as unknown as Record<string, unknown>[]}
          loading={loading}
          searchable
          emptyMessage="No returns found"
        />
      </Card>

      {/* Resolution Dialog */}
      <Dialog open={resolutionDialogOpen} onOpenChange={setResolutionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' && 'Approve Return'}
              {actionType === 'reject' && 'Reject Return'}
              {actionType === 'complete' && 'Complete Return'}
            </DialogTitle>
            <DialogDescription>
              Return {selectedReturn?.id} for order {selectedReturn?.orderId}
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
