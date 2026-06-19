import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Eye, Pencil, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { get, post, put, del } from '@/lib/api'
import type { Lead, LeadStatus, User, ApiResponse, PaginatedResponse } from '@/types'

const leadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(1, 'Phone is required'),
  product: z.string().min(1, 'Product is required'),
  assignedTo: z.string().min(1, 'Assigned user is required'),
})

type LeadFormData = z.infer<typeof leadSchema>

const LEAD_STATUS_OPTIONS: { value: LeadStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'converted', label: 'Converted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'follow_up', label: 'Follow Up' },
]

const PLACEHOLDER_LEADS: Lead[] = [
  {
    id: '1',
    name: 'Rahim Uddin',
    phone: '01712345678',
    product: 'Premium Package',
    status: 'new',
    assignedTo: 'user-1',
    createdAt: '2026-06-18T10:00:00Z',
    updatedAt: '2026-06-18T10:00:00Z',
  },
  {
    id: '2',
    name: 'Karim Ahmed',
    phone: '01912345678',
    product: 'Basic Package',
    status: 'contacted',
    assignedTo: 'user-2',
    createdAt: '2026-06-17T09:30:00Z',
    updatedAt: '2026-06-17T09:30:00Z',
  },
  {
    id: '3',
    name: 'Fatima Begum',
    phone: '01612345678',
    product: 'Standard Package',
    status: 'interested',
    assignedTo: 'user-1',
    createdAt: '2026-06-16T14:00:00Z',
    updatedAt: '2026-06-16T14:00:00Z',
  },
  {
    id: '4',
    name: 'Nasir Khan',
    phone: '01812345678',
    product: 'Premium Package',
    status: 'confirmed',
    assignedTo: 'user-3',
    createdAt: '2026-06-15T11:00:00Z',
    updatedAt: '2026-06-15T11:00:00Z',
  },
  {
    id: '5',
    name: 'Sara Islam',
    phone: '01512345678',
    product: 'Enterprise Package',
    status: 'converted',
    assignedTo: 'user-2',
    createdAt: '2026-06-14T08:45:00Z',
    updatedAt: '2026-06-14T08:45:00Z',
  },
]

const PLACEHOLDER_USERS: User[] = [
  { id: 'user-1', name: 'Tanvir Hassan', email: '', phone: '', role: 'telesales', status: 'active', shift: 'morning', createdAt: '', updatedAt: '' },
  { id: 'user-2', name: 'Sabrina Akter', email: '', phone: '', role: 'telesales', status: 'active', shift: 'morning', createdAt: '', updatedAt: '' },
  { id: 'user-3', name: 'Monirul Islam', email: '', phone: '', role: 'telesales', status: 'active', shift: 'evening', createdAt: '', updatedAt: '' },
]

export function LeadsList() {
  const [leads, setLeads] = useState<Lead[]>(PLACEHOLDER_LEADS)
  const [users] = useState<User[]>(PLACEHOLDER_USERS)
  const [loading, setLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Dialog states
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null)
  const [bulkAssignDialogOpen, setBulkAssignDialogOpen] = useState(false)
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([])
  const [bulkAssignUser, setBulkAssignUser] = useState('')

  const form = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: '',
      phone: '',
      product: '',
      assignedTo: '',
    },
  })

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'all') params.status = statusFilter
      if (searchQuery) params.search = searchQuery
      const res = await get<ApiResponse<PaginatedResponse<Lead>>>('/leads', { params })
      setLeads(res.data.data.data)
    } catch {
      // Use placeholder data as fallback
    } finally {
      setLoading(false)
    }
  }, [statusFilter, searchQuery])

  useEffect(() => {
    fetchLeads()
  }, [fetchLeads])

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter
    const matchesSearch =
      !searchQuery ||
      lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.phone.includes(searchQuery) ||
      lead.product.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesStatus && matchesSearch
  })

  const getUserName = (userId: string) => {
    return users.find((u) => u.id === userId)?.name || userId
  }

  const openCreateDialog = () => {
    setEditingLead(null)
    form.reset({ name: '', phone: '', product: '', assignedTo: '' })
    setFormDialogOpen(true)
  }

  const openEditDialog = (lead: Lead) => {
    setEditingLead(lead)
    form.reset({
      name: lead.name,
      phone: lead.phone,
      product: lead.product,
      assignedTo: lead.assignedTo,
    })
    setFormDialogOpen(true)
  }

  const handleFormSubmit = async (data: LeadFormData) => {
    try {
      if (editingLead) {
        await put(`/leads/${editingLead.id}`, data)
        setLeads((prev) =>
          prev.map((l) =>
            l.id === editingLead.id ? { ...l, ...data, updatedAt: new Date().toISOString() } : l,
          ),
        )
        toast.success('Lead updated successfully')
      } else {
        const res = await post<ApiResponse<Lead>>('/leads', data)
        const newLead: Lead = {
          id: res.data.data?.id || String(Date.now()),
          ...data,
          status: 'new',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        setLeads((prev) => [newLead, ...prev])
        toast.success('Lead created successfully')
      }
      setFormDialogOpen(false)
      form.reset()
    } catch {
      toast.error(editingLead ? 'Failed to update lead' : 'Failed to create lead')
    }
  }

  const handleDelete = async () => {
    if (!deletingLead) return
    try {
      await del(`/leads/${deletingLead.id}`)
      setLeads((prev) => prev.filter((l) => l.id !== deletingLead.id))
      toast.success('Lead deleted successfully')
    } catch {
      toast.error('Failed to delete lead')
    }
    setDeleteDialogOpen(false)
    setDeletingLead(null)
  }

  const handleBulkAssign = async () => {
    if (!bulkAssignUser || selectedLeadIds.length === 0) return
    try {
      await post('/leads/bulk-assign', { leadIds: selectedLeadIds, userId: bulkAssignUser })
      setLeads((prev) =>
        prev.map((l) =>
          selectedLeadIds.includes(l.id) ? { ...l, assignedTo: bulkAssignUser } : l,
        ),
      )
      toast.success(`${selectedLeadIds.length} leads assigned successfully`)
      setSelectedLeadIds([])
      setBulkAssignDialogOpen(false)
      setBulkAssignUser('')
    } catch {
      toast.error('Failed to assign leads')
    }
  }

  const toggleLeadSelection = (leadId: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId],
    )
  }

  const columns = [
    {
      key: 'select',
      header: '',
      className: 'w-[40px]',
      render: (row: Record<string, unknown>) => {
        const lead = row as unknown as Lead
        return (
          <input
            type="checkbox"
            checked={selectedLeadIds.includes(lead.id)}
            onChange={() => toggleLeadSelection(lead.id)}
            onClick={(e) => e.stopPropagation()}
            className="h-4 w-4 rounded border-gray-300"
          />
        )
      },
    },
    { key: 'name', header: 'Name', sortable: true },
    { key: 'phone', header: 'Phone' },
    { key: 'product', header: 'Product' },
    {
      key: 'status',
      header: 'Status',
      render: (row: Record<string, unknown>) => {
        const lead = row as unknown as Lead
        return <StatusBadge status={lead.status} />
      },
    },
    {
      key: 'assignedTo',
      header: 'Assigned To',
      render: (row: Record<string, unknown>) => {
        const lead = row as unknown as Lead
        return getUserName(lead.assignedTo)
      },
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (row: Record<string, unknown>) => {
        const lead = row as unknown as Lead
        return new Date(lead.createdAt).toLocaleDateString()
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-[120px]',
      render: (row: Record<string, unknown>) => {
        const lead = row as unknown as Lead
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" onClick={() => window.location.href = `/leads/${lead.id}`}>
              <Eye className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => openEditDialog(lead)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setDeletingLead(lead)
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
        title="Leads"
        description="Manage telesales leads"
        action={{
          label: 'Add Lead',
          onClick: openCreateDialog,
          icon: <Plus className="mr-2 h-4 w-4" />,
        }}
      />

      {/* Filters and Bulk Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {LEAD_STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedLeadIds.length > 0 && (
          <Button variant="secondary" onClick={() => setBulkAssignDialogOpen(true)}>
            <Users className="mr-2 h-4 w-4" />
            Assign {selectedLeadIds.length} Lead{selectedLeadIds.length > 1 ? 's' : ''}
          </Button>
        )}
      </div>

      {/* Leads Table */}
      <Card className="p-0 overflow-hidden">
        <DataTable
          columns={columns}
          data={filteredLeads as unknown as Record<string, unknown>[]}
          loading={loading}
          searchable
          onSearch={setSearchQuery}
          emptyMessage="No leads found"
          onRowClick={(row) => {
            const lead = row as unknown as Lead
            window.location.href = `/leads/${lead.id}`
          }}
        />
      </Card>

      {/* Create/Edit Lead Dialog */}
      <Dialog open={formDialogOpen} onOpenChange={setFormDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLead ? 'Edit Lead' : 'Add New Lead'}</DialogTitle>
            <DialogDescription>
              {editingLead
                ? 'Update the lead information below.'
                : 'Fill in the details to create a new lead.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" placeholder="Customer name" {...form.register('name')} />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" placeholder="01XXXXXXXXX" {...form.register('phone')} />
              {form.formState.errors.phone && (
                <p className="text-sm text-destructive">{form.formState.errors.phone.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="product">Product</Label>
              <Input id="product" placeholder="Product name" {...form.register('product')} />
              {form.formState.errors.product && (
                <p className="text-sm text-destructive">{form.formState.errors.product.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="assignedTo">Assigned To</Label>
              <Select
                value={form.watch('assignedTo')}
                onValueChange={(value) => form.setValue('assignedTo', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select telesales user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.assignedTo && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.assignedTo.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {editingLead ? 'Update Lead' : 'Create Lead'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Lead"
        description={`Are you sure you want to delete lead "${deletingLead?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        variant="destructive"
      />

      {/* Bulk Assign Dialog */}
      <Dialog open={bulkAssignDialogOpen} onOpenChange={setBulkAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Assign Leads</DialogTitle>
            <DialogDescription>
              Assign {selectedLeadIds.length} selected lead(s) to a telesales user.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bulkAssignUser">Assign To</Label>
              <Select value={bulkAssignUser} onValueChange={setBulkAssignUser}>
                <SelectTrigger>
                  <SelectValue placeholder="Select telesales user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBulkAssign} disabled={!bulkAssignUser}>
              Assign Leads
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
