import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Edit3,
  ScanLine,
  User,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { post, get } from '@/lib/api'
import type { ExtractedOrder, Customer, ApiResponse } from '@/types'

const EXAMPLE_TEXT = `Name: Rahim Uddin
Phone: 01712345678
Address: 123 Main St, Gulshan, Dhaka
Product: Premium Widget x2
Quantity: 2`

export function OrderExtraction() {
  const navigate = useNavigate()
  const [rawText, setRawText] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [extracted, setExtracted] = useState<ExtractedOrder | null>(null)
  const [editing, setEditing] = useState(false)
  const [editedData, setEditedData] = useState<ExtractedOrder | null>(null)
  const [creating, setCreating] = useState(false)
  const [duplicateWarning, setDuplicateWarning] = useState(false)
  const [existingCustomer, setExistingCustomer] = useState<Customer | null>(null)

  const handleExtract = async () => {
    if (!rawText.trim()) {
      toast.error('Please paste some text to extract')
      return
    }
    setExtracting(true)
    try {
      const res = await post<ApiResponse<ExtractedOrder>>('/orders/extract', {
        text: rawText,
      })
      const data = res.data.data
      setExtracted(data)
      setEditedData({ ...data })
      setEditing(false)
      setDuplicateWarning(false)
      setExistingCustomer(null)

      // Check for duplicate customer by phone
      if (data.phone) {
        try {
          const custRes = await get<ApiResponse<{ data: Customer[] }>>('/customers', {
            params: { search: data.phone, perPage: 5 },
          })
          const customers = Array.isArray(custRes.data.data)
            ? custRes.data.data
            : custRes.data.data.data || []
          const match = customers.find(
            (c) => c.phone === data.phone || c.customerName.toLowerCase() === data.name.toLowerCase()
          )
          if (match) {
            setDuplicateWarning(true)
            setExistingCustomer(match)
          }
        } catch {
          // Silently fail - duplicate check is optional
        }
      }

      toast.success('Order details extracted successfully')
    } catch {
      toast.error('Failed to extract order details')
    } finally {
      setExtracting(false)
    }
  }

  const handleCreateOrder = async () => {
    const data = editedData || extracted
    if (!data) return
    setCreating(true)
    try {
      const orderData = {
        customerName: data.name,
        phone: data.phone,
        address: data.address,
        productName: data.product,
        quantity: data.quantity,
        source: 'manual' as const,
      }
      const res = await post<ApiResponse<{ id: string }>>('/orders', orderData)
      toast.success('Order created successfully')
      navigate(`/orders/${res.data.data.id}`)
    } catch {
      toast.error('Failed to create order')
    } finally {
      setCreating(false)
    }
  }

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600 bg-green-50 border-green-200'
    if (score >= 0.5) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    return 'text-red-600 bg-red-50 border-red-200'
  }

  const getConfidenceLabel = (score: number) => {
    if (score >= 0.8) return 'High'
    if (score >= 0.5) return 'Medium'
    return 'Low'
  }

  const displayData = editing ? editedData : extracted

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Extraction"
        description="Extract order details from text using AI"
        breadcrumbs={[
          { label: 'Orders', href: '/orders' },
          { label: 'Extract' },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Side - Text Input */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScanLine className="h-5 w-5" />
              Paste Order Text
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder={EXAMPLE_TEXT}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="min-h-[300px] font-mono text-sm"
            />
            <Button
              onClick={handleExtract}
              disabled={extracting || !rawText.trim()}
              className="w-full"
            >
              {extracting ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span className="ml-2">Extracting...</span>
                </>
              ) : (
                <>
                  <Bot className="mr-2 h-4 w-4" />
                  Extract Order
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Right Side - Extracted Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Extracted Preview
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!extracted ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                <ScanLine className="mb-4 h-12 w-12 opacity-30" />
                <p>Paste text on the left and click Extract to preview results.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Confidence & Source */}
                <div className="flex items-center gap-3">
                  <Badge
                    variant="outline"
                    className={getConfidenceColor(extracted.confidence)}
                  >
                    {getConfidenceLabel(extracted.confidence)} Confidence (
                    {Math.round(extracted.confidence * 100)}%)
                  </Badge>
                  <Badge variant="secondary" className="capitalize">
                    Source: {extracted.source}
                  </Badge>
                  {editing && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(false)}
                    >
                      Cancel Edit
                    </Button>
                  )}
                </div>

                <Separator />

                {/* Extracted Fields */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <User className="h-3 w-3" /> Name
                    </Label>
                    {editing ? (
                      <Input
                        value={displayData?.name || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, name: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{extracted.name}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Phone</Label>
                    {editing ? (
                      <Input
                        value={displayData?.phone || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, phone: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{extracted.phone}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Address</Label>
                    {editing ? (
                      <Input
                        value={displayData?.address || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, address: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{extracted.address}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Product</Label>
                    {editing ? (
                      <Input
                        value={displayData?.product || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, product: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{extracted.product}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Quantity</Label>
                    {editing ? (
                      <Input
                        type="number"
                        value={displayData?.quantity || 1}
                        onChange={(e) =>
                          editedData &&
                          setEditedData({
                            ...editedData,
                            quantity: parseInt(e.target.value) || 1,
                          })
                        }
                      />
                    ) : (
                      <p className="font-medium">{extracted.quantity}</p>
                    )}
                  </div>
                </div>

                {/* Edit Button */}
                {!editing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(true)}
                  >
                    <Edit3 className="mr-2 h-4 w-4" />
                    Edit Details
                  </Button>
                )}

                <Separator />

                {/* Duplicate Warning */}
                {duplicateWarning && existingCustomer && (
                  <div className="flex items-start gap-3 rounded-md border border-yellow-200 bg-yellow-50 p-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-yellow-800">
                        Duplicate Customer Detected
                      </p>
                      <p className="text-xs text-yellow-700">
                        A customer with the same phone number already exists:{' '}
                        <strong>{existingCustomer.customerName}</strong> ({existingCustomer.phone})
                      </p>
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs text-yellow-700"
                        onClick={() => navigate(`/customers/${existingCustomer.id}`)}
                      >
                        View existing customer →
                      </Button>
                    </div>
                  </div>
                )}

                {/* Create Order Button */}
                <Button
                  onClick={handleCreateOrder}
                  disabled={creating}
                  className="w-full"
                >
                  {creating ? 'Creating Order...' : 'Create Order'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
