import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { formatDate } from '@/lib/utils'
import { get, post, put, del } from '@/lib/api'
import type { Customer, ApiResponse, PaginatedResponse } from '@/types'

const customerSchema = z.object({
  customer_name: z.string().min(1, 'Name is required'),
  phone: z.string().min(1, 'Phone is required'),
  secondary_phone: z.string().optional(),
  address: z.string().optional(),
  district: z.string().optional(),
  area: z.string().optional(),
})

type CustomerFormData = z.infer<typeof customerSchema>

export function CustomersList() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null)
  const [deleting, setDeleting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      customer_name: '',
      phone: '',
      secondary_phone: '',
      address: '',
      district: '',
      area: '',
    },
  })

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await get<ApiResponse<PaginatedResponse<Customer>>>('/customers', {
        params: { page, per_page: 20, search: searchQuery || undefined },
      })
      setCustomers(res.data.data.data)
      setTotalPages(res.data.data.last_page)
    } catch {
      toast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }, [page, searchQuery])

/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])/* eslint-enable react-hooks/set-state-in-effect */


/* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setPage(1)
  }, [searchQuery])/* eslint-enable react-hooks/set-state-in-effect */


  const openAddDialog = () => {
    setEditingCustomer(null)
    reset({ customer_name: '', phone: '', secondary_phone: '', address: '', district: '', area: '' })
    setFormOpen(true)
  }

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer)
    reset({
      customer_name: customer.customer_name,
      phone: customer.phone,
      secondary_phone: customer.secondary_phone || '',
      address: customer.address || '',
      district: customer.district || '',
      area: customer.area || '',
    })
    setFormOpen(true)
  }

  const onSubmit = async (data: CustomerFormData) => {
    setSubmitting(true)
    try {
      if (editingCustomer) {
        await put(`/customers/${editingCustomer.id}`, data)
        toast.success('Customer updated successfully')
      } else {
        await post('/customers', data)
        toast.success('Customer created successfully')
      }
      setFormOpen(false)
      fetchCustomers()
    } catch {
      toast.error(editingCustomer ? 'Failed to update customer' : 'Failed to create customer')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingCustomer) return
    setDeleting(true)
    try {
      await del(`/customers/${deletingCustomer.id}`)
      toast.success('Customer deleted successfully')
      setDeleteDialogOpen(false)
      setDeletingCustomer(null)
      fetchCustomers()
    } catch {
      toast.error('Failed to delete customer')
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'customer_name',
      header: 'Name',
      sortable: true,
      render: (row: Record<string, unknown>) => (
        <span className="font-medium">{row.customer_name as string}</span>
      ),
    },
    { key: 'phone', header: 'Phone' },
    { key: 'secondary_phone', header: 'Secondary Phone' },
    { key: 'district', header: 'District' },
    { key: 'area', header: 'Area' },
    {
      key: 'created_at',
      header: 'Created',
      render: (row: Record<string, unknown>) => formatDate(row.created_at as string),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-[120px]',
      render: (row: Record<string, unknown>) => {
        const customer = row as unknown as Customer
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/customers/${customer.id}`)
              }}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                openEditDialog(customer)
              }}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                setDeletingCustomer(customer)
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
        title="Customers"
        description="Manage your customer database"
        action={{
          label: 'Add Customer',
          onClick: openAddDialog,
          icon: <Plus className="mr-2 h-4 w-4" />,
        }}
      />

      <DataTable
        columns={columns}
        data={customers as unknown as Record<string, unknown>[]}
        loading={loading}
        emptyMessage="No customers found"
        searchable
        onSearch={setSearchQuery}
        onRowClick={(row) => {
          const customer = row as unknown as Customer
          navigate(`/customers/${customer.id}`)
        }}
        pagination={{
          page,
          totalPages,
          onPageChange: setPage,
        }}
      />

      {/* Add/Edit Customer Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add Customer'}</DialogTitle>
            <DialogDescription>
              {editingCustomer
                ? 'Update the customer information below.'
                : 'Fill in the details to add a new customer.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customer_name">Name *</Label>
              <Input
                id="customer_name"
                placeholder="Customer name"
                {...register('customer_name')}
              />
              {errors.customer_name && (
                <p className="text-sm text-destructive">{errors.customer_name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone *</Label>
              <Input
                id="phone"
                placeholder="01XXXXXXXXX"
                {...register('phone')}
              />
              {errors.phone && (
                <p className="text-sm text-destructive">{errors.phone.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="secondary_phone">Secondary Phone</Label>
              <Input
                id="secondary_phone"
                placeholder="01XXXXXXXXX"
                {...register('secondary_phone')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                placeholder="Full address"
                {...register('address')}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="district">District</Label>
                <Input
                  id="district"
                  placeholder="District"
                  {...register('district')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="area">Area</Label>
                <Input
                  id="area"
                  placeholder="Area"
                  {...register('area')}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editingCustomer ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Customer"
        description={`Are you sure you want to delete "${deletingCustomer?.customer_name}"? This action cannot be undone.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        onConfirm={handleDelete}
        variant="destructive"
      />
    </div>
  )
}
