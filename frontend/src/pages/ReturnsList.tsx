import { useState, useEffect, useCallback } from 'react'
import { CheckCircle, XCircle, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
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
import { get, post, put } from '@/lib/api'
import type { ReturnOrder, ApiResponse, PaginatedResponse } from '@/types'

export function ReturnsList() {
  const [returns, setReturns] = useState<ReturnOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [newOrderId, setNewOrderId] = useState('')
  const [newReason, setNewReason] = useState('')
  const [selected, setSelected] = useState<ReturnOrder | null>(null)
  const [resolution, setResolution] = useState('')

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = { per_page: 50 }
      if (statusFilter !== 'all') params.status = statusFilter
      const res = await get<ApiResponse<PaginatedResponse<ReturnOrder>>>('/fulfillment/returns', { params })
      setReturns(res.data.data.data || [])
    } catch {
      toast.error('Failed to load returns')
      setReturns([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    let active = true
    const params: Record<string, string | number> = { per_page: 50 }
    if (statusFilter !== 'all') params.status = statusFilter
    get<ApiResponse<PaginatedResponse<ReturnOrder>>>('/fulfillment/returns', { params })
      .then((res) => {
        if (active) setReturns(res.data.data.data || [])
      })
      .catch(() => {
        if (active) {
          toast.error('Failed to load returns')
          setReturns([])
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [statusFilter])

  const handleCreate = async () => {
    if (!newOrderId || !newReason.trim()) {
      toast.error('Order ID and reason are required')
      return
    }
    try {
      await post('/fulfillment/returns', { order_id: Number(newOrderId), reason: newReason })
      toast.success('Return request created')
      setCreateOpen(false)
      setNewOrderId('')
      setNewReason('')
      void fetchReturns()
    } catch {
      toast.error('Failed to create return request')
    }
  }

  const updateStatus = async (id: number, status: string, note?: string) => {
    try {
      await put(`/fulfillment/returns/${id}`, { status, ...(note !== undefined ? { resolution: note } : {}) })
      toast.success(`Return #${id} updated to ${status}`)
      setSelected(null)
      setResolution('')
      void fetchReturns()
    } catch {
      toast.error('Failed to update return')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Returns"
        description="Manage product return requests and resolutions"
        action={{
          label: 'New Return',
          onClick: () => setCreateOpen(true),
          icon: <Plus className="mr-2 h-4 w-4" />,
        }}
      />

      <div className="flex items-center gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : returns.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No return requests found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="p-3">ID</th>
                  <th className="p-3">Order</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Resolution</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {returns.map((ret) => (
                  <tr key={ret.id}>
                    <td className="p-3 font-mono">#{ret.id}</td>
                    <td className="p-3">Order #{ret.order_id}</td>
                    <td className="p-3">{ret.reason}</td>
                    <td className="p-3"><StatusBadge status={ret.status} /></td>
                    <td className="p-3 text-muted-foreground">{ret.resolution || '—'}</td>
                    <td className="space-x-1 p-3 text-right">
                      {ret.status === 'pending' && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => void updateStatus(ret.id, 'approved')}>
                            <CheckCircle className="mr-1 h-3 w-3" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => void updateStatus(ret.id, 'rejected')}>
                            <XCircle className="mr-1 h-3 w-3" /> Reject
                          </Button>
                        </>
                      )}
                      {ret.status === 'approved' && (
                        <Button size="sm" onClick={() => { setSelected(ret); setResolution(ret.resolution || '') }}>
                          Complete
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Return Request</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Order ID</Label>
              <Input type="number" value={newOrderId} onChange={(e) => setNewOrderId(e.target.value)} placeholder="e.g. 1" />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Textarea value={newReason} onChange={(e) => setNewReason(e.target.value)} placeholder="Describe the return reason..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleCreate()}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Complete Return #{selected?.id}</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Resolution Notes</Label>
            <Textarea value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Refund processed, item restocked..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button onClick={() => selected && void updateStatus(selected.id, 'completed', resolution)}>
              Mark Completed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
