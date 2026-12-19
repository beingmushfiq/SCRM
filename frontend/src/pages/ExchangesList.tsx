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
import type { Exchange, ApiResponse, PaginatedResponse } from '@/types'

export function ExchangesList() {
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [newOrderId, setNewOrderId] = useState('')
  const [newReason, setNewReason] = useState('')
  const [selected, setSelected] = useState<Exchange | null>(null)
  const [resolution, setResolution] = useState('')

  const fetchExchanges = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = { per_page: 50 }
      if (statusFilter !== 'all') params.status = statusFilter
      const res = await get<ApiResponse<PaginatedResponse<Exchange>>>('/fulfillment/exchanges', { params })
      setExchanges(res.data.data.data || [])
    } catch {
      toast.error('Failed to load exchanges')
      setExchanges([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    let active = true
    const params: Record<string, string | number> = { per_page: 50 }
    if (statusFilter !== 'all') params.status = statusFilter
    get<ApiResponse<PaginatedResponse<Exchange>>>('/fulfillment/exchanges', { params })
      .then((res) => {
        if (active) setExchanges(res.data.data.data || [])
      })
      .catch(() => {
        if (active) {
          toast.error('Failed to load exchanges')
          setExchanges([])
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
      await post('/fulfillment/exchanges', { order_id: Number(newOrderId), reason: newReason })
      toast.success('Exchange request created')
      setCreateOpen(false)
      setNewOrderId('')
      setNewReason('')
      void fetchExchanges()
    } catch {
      toast.error('Failed to create exchange request')
    }
  }

  const updateStatus = async (id: number, status: string, note?: string) => {
    try {
      await put(`/fulfillment/exchanges/${id}`, { status, ...(note !== undefined ? { resolution: note } : {}) })
      toast.success(`Exchange #${id} updated to ${status}`)
      setSelected(null)
      setResolution('')
      void fetchExchanges()
    } catch {
      toast.error('Failed to update exchange')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exchanges"
        description="Manage product exchange requests and resolutions"
        action={{
          label: 'New Exchange',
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
        ) : exchanges.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No exchange requests found.</div>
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
                {exchanges.map((exc) => (
                  <tr key={exc.id}>
                    <td className="p-3 font-mono">#{exc.id}</td>
                    <td className="p-3">Order #{exc.order_id}</td>
                    <td className="p-3">{exc.reason}</td>
                    <td className="p-3"><StatusBadge status={exc.status} /></td>
                    <td className="p-3 text-muted-foreground">{exc.resolution || '—'}</td>
                    <td className="space-x-1 p-3 text-right">
                      {exc.status === 'pending' && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => void updateStatus(exc.id, 'approved')}>
                            <CheckCircle className="mr-1 h-3 w-3" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => void updateStatus(exc.id, 'rejected')}>
                            <XCircle className="mr-1 h-3 w-3" /> Reject
                          </Button>
                        </>
                      )}
                      {exc.status === 'approved' && (
                        <Button size="sm" onClick={() => { setSelected(exc); setResolution(exc.resolution || '') }}>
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
          <DialogHeader><DialogTitle>Create Exchange Request</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Order ID</Label>
              <Input type="number" value={newOrderId} onChange={(e) => setNewOrderId(e.target.value)} placeholder="e.g. 1" />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Textarea value={newReason} onChange={(e) => setNewReason(e.target.value)} placeholder="Describe the exchange reason..." />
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
          <DialogHeader><DialogTitle>Complete Exchange #{selected?.id}</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Resolution Notes</Label>
            <Textarea value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Replacement shipped..." />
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
