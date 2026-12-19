import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod/v4'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { post, get } from '@/lib/api'
import type { Customer, User, ApiResponse } from '@/types'

const orderSchema = z.object({
  customer_id: z.string().min(1, 'Customer is required'),
  product_name: z.string().min(1, 'Product name is required'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
  price: z.coerce.number().min(0, 'Price must be a positive number'),
  order_notes: z.string().optional(),
  source: z.string().min(1, 'Source is required'),
  assigned_agent: z.string().optional(),
})

type OrderFormData = z.infer<typeof orderSchema>

export function OrderForm() {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  // Customer search
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerResults, setCustomerResults] = useState<Customer[]>([])
  const [searchingCustomers, setSearchingCustomers] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Agents
  const [agents, setAgents] = useState<User[]>([])
  const [loadingAgents, setLoadingAgents] = useState(true)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema) as Resolver<OrderFormData>,
    defaultValues: {
      customer_id: '',
      product_name: '',
      quantity: 1,
      price: 0,
      order_notes: '',
      source: '',
      assigned_agent: '',
    },
  })

  const watchSource = watch('source')

  // Fetch agents
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await get<ApiResponse<User[]>>('/users', {
          params: { role: 'agent' },
        })
        const data = res.data.data
        setAgents(Array.isArray(data) ? data : [])
      } catch {
        // Silently fail - agents are optional
      } finally {
        setLoadingAgents(false)
      }
    }
    fetchAgents()
  }, [])

  // Search customers
  const searchCustomers = useCallback(async (query: string) => {
    if (query.length < 2) {
      setCustomerResults([])
      return
    }
    setSearchingCustomers(true)
    try {
      const res = await get<ApiResponse<{ data: Customer[] }>>('/customers', {
        params: { search: query, per_page: 10 },
      })
      const data = res.data.data
      setCustomerResults(Array.isArray(data) ? data : data.data || [])
    } catch {
      setCustomerResults([])
    } finally {
      setSearchingCustomers(false)
    }
  }, [])

  useEffect(() => {
    const debounce = setTimeout(() => {
      searchCustomers(customerSearch)
    }, 300)
    return () => clearTimeout(debounce)
  }, [customerSearch, searchCustomers])

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
    setValue('customer_id', String(customer.id))
    setCustomerSearch(customer.customer_name)
    setShowDropdown(false)
  }

  const onSubmit = async (data: OrderFormData) => {
    setSubmitting(true)
    try {
      const res = await post<ApiResponse<{ id: string }>>('/orders', data)
      toast.success('Order created successfully')
      navigate(`/orders/${res.data.data.id}`)
    } catch {
      toast.error('Failed to create order')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="New Order"
        breadcrumbs={[
          { label: 'Orders', href: '/orders' },
          { label: 'New Order' },
        ]}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Customer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative" ref={dropdownRef}>
              <Label htmlFor="customerSearch">Search Customer *</Label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="customerSearch"
                  placeholder="Search by name or phone..."
                  className="pl-9"
                  value={selectedCustomer ? selectedCustomer.customer_name : customerSearch}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value)
                    setSelectedCustomer(null)
                    setValue('customer_id', '')
                    setShowDropdown(true)
                  }}
                  onFocus={() => {
                    if (customerResults.length > 0) setShowDropdown(true)
                  }}
                />
                {searchingCustomers && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <LoadingSpinner size="sm" />
                  </div>
                             )}
              </div>
              {showDropdown && customerResults.length > 0 && (
                <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
                  {customerResults.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      className="flex w-full flex-col px-4 py-2 text-left text-sm hover:bg-accent"
                      onClick={() => selectCustomer(customer)}
                    >
                      <span className="font-medium">{customer.customer_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {customer.phone} • {customer.district || 'N/A'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {showDropdown && customerSearch.length >= 2 && customerResults.length === 0 && !searchingCustomers && (
                <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover p-4 text-center text-sm text-muted-foreground shadow-md">
                  No customers found
                </div>
              )}
            </div>
            <input type="hidden" {...register('customer_id')} />
            {errors.customer_id && (
              <p className="mt-1 text-sm text-destructive">{errors.customer_id.message}</p>
            )}
            {selectedCustomer && (
              <div className="mt-2 rounded-md border bg-muted/50 p-3">
                <p className="text-sm">
                  <span className="font-medium">{selectedCustomer.customer_name}</span>
                  {' '}• {selectedCustomer.phone}
                  {selectedCustomer.district && ` • ${selectedCustomer.district}`}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="product_name">Product Name *</Label>
              <Input
                id="product_name"
                placeholder="Product name"
                {...register('product_name')}
              />
              {errors.product_name && (
                <p className="text-sm text-destructive">{errors.product_name.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  {...register('quantity')}
                />
                {errors.quantity && (
                  <p className="text-sm text-destructive">{errors.quantity.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price (৳) *</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  {...register('price')}
                />
                {errors.price && (
                  <p className="text-sm text-destructive">{errors.price.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="order_notes">Notes</Label>
              <Textarea
                id="order_notes"
                placeholder="Additional order notes..."
                {...register('order_notes')}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Source *</Label>
                <Select
                  value={watchSource}
                  onValueChange={(value) => setValue('source', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="messenger">Messenger</SelectItem>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                  </SelectContent>
                </Select>
                <input type="hidden" {...register('source')} />
                {errors.source && (
                  <p className="text-sm text-destructive">{errors.source.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Assigned Agent</Label>
                <Select
                  value={watch('assigned_agent')}
                  onValueChange={(value) => setValue('assigned_agent', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select agent (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingAgents ? (
                      <SelectItem value="" disabled>
                        Loading agents...
                      </SelectItem>
                    ) : (
                      agents.map((agent) => (
                        <SelectItem key={agent.id} value={String(agent.id)}>
                          {agent.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/orders')}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Order'}
          </Button>
        </div>
      </form>
    </div>
  )
}
