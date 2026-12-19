import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { get, post } from '@/lib/api'
import type { ApiResponse, AssigneeOption, Lead, PaginatedResponse } from '@/types'

export function LeadsList() {
  const navigate = useNavigate()
  const [leads, setLeads] = useState<Lead[]>([])
  const [assignees, setAssignees] = useState<AssigneeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', product: '', assigned_to: '' })

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = { per_page: 50 }
      if (statusFilter !== 'all') params.status = statusFilter
      if (search.trim()) params.search = search.trim()
      const res = await get<ApiResponse<PaginatedResponse<Lead>>>('/leads', { params })
      setLeads(res.data.data.data || [])
    } catch {
      toast.error('Failed to load leads')
      setLeads([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    let active = true
    const params: Record<string, string | number> = { per_page: 50 }
    if (statusFilter !== 'all') params.status = statusFilter
    if (search.trim()) params.search = search.trim()
    get<ApiResponse<PaginatedResponse<Lead>>>('/leads', { params })
      .then((res) => {
        if (active) setLeads(res.data.data.data || [])
      })
      .catch(() => {
        if (active) {
          toast.error('Failed to load leads')
          setLeads([])
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [statusFilter, search])

  useEffect(() => {
    let active = true
    get<ApiResponse<AssigneeOption[]>>('/users/assignees')
      .then((res) => {
        if (active) setAssignees(res.data.data.filter((u) => u.role === 'telesales' || u.role === 'admin'))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Name and phone are required')
      return
    }
    try {
      await post('/leads', {
        name: form.name,
        phone: form.phone,
        product: form.product || null,
        assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
      })
      toast.success('Lead created')
      setCreateOpen(false)
      setForm({ name: '', phone: '', product: '', assigned_to: '' })
      void fetchLeads()
    } catch {
      toast.error('Failed to create lead')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telesales Leads"
        description="Manage incoming leads and call assignments"
        action={{
          label: 'Add Lead',
          onClick: () => setCreateOpen(true),
          icon: <Plus className="mr-2 h-4 w-4" />,
        }}
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, or product..."
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="contacted">Contacted</SelectItem>
            <SelectItem value="interested">Interested</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="converted">Converted</SelectItem>
            <SelectItem value="follow_up">Follow Up</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          onClick={async () => {
            try {
              const res = await post<ApiResponse<unknown> & { assigned_count?: number }>('/leads/auto-assign')
              toast.success(`Auto-assigned ${res.data.assigned_count ?? 0} lead(s) (least-loaded)`)
              void fetchLeads()
            } catch {
              toast.error('Auto-assign failed')
            }
          }}
        >
          <Sparkles className="mr-2 h-4 w-4" /> Auto-Assign
        </Button>
      </div>

      <Card>
        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : leads.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No leads found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="p-3">ID</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Score</th>
                  <th className="p-3">Assigned To</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                  >
                    <td className="p-3 font-mono">#{lead.id}</td>
                    <td className="p-3 font-medium">{lead.name}</td>
                    <td className="p-3">{lead.phone}</td>
                    <td className="p-3">{lead.product || '—'}</td>
                    <td className="p-3"><StatusBadge status={lead.status} /></td>
                    <td className="p-3">
                      <Badge variant={lead.temperature === 'hot' ? 'destructive' : lead.temperature === 'warm' ? 'default' : 'secondary'}>
                        {lead.score ?? 0} · {(lead.temperature ?? 'cold').toUpperCase()}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted-foreground">{lead.assignee?.name ?? 'Unassigned'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add New Lead</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Product</Label>
              <Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Assign To</Label>
              <Select value={form.assigned_to} onValueChange={(v) => setForm({ ...form, assigned_to: v })}>
                <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent>
                  {assignees.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleCreate()}>Create Lead</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
