import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Edit3,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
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
import { post } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { ExtractedOrder, Customer, ApiResponse, Order } from '@/types'

const EXAMPLE_TEXT = `Name: Rahim Uddin
Phone: 01712345678
Address: House 12, Road 5, Gulshan, Dhaka
Product: Herbal Oil x2
Quantity: 2
Price: 1200`

export function OrderExtraction() {
  const navigate = useNavigate()
  const [rawText, setRawText] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [extracted, setExtracted] = useState<ExtractedOrder | null>(null)
  const [editing, setEditing] = useState(false)
  const [editedData, setEditedData] = useState<ExtractedOrder | null>(null)
  const [creating, setCreating] = useState(false)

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
      toast.success(`Order details extracted (${data.extraction_method})`)
    } catch {
      toast.error('Failed to extract order details')
    } finally {
      setExtracting(false)
    }
  }

  const handleCreateOrder = async () => {
    const data = editedData || extracted
    if (!data) return
    if (!data.phone || !data.product_name) {
      toast.error('Phone and product name are required before creating an order.')
      return
    }

    setCreating(true)
    try {
      let customerId = data.existing_customer?.id

      if (!customerId) {
        const custRes = await post<ApiResponse<Customer>>('/customers', {
          customer_name: data.customer_name || 'Walk-in Customer',
          phone: data.phone,
          address: data.address || null,
          district: data.district || null,
          area: data.area || null,
        })
        customerId = custRes.data.data.id
      }

      const orderRes = await post<ApiResponse<Order>>('/orders', {
        customer_id: customerId,
        product_name: data.product_name,
        quantity: data.quantity || 1,
        price: data.price ?? 0,
        order_notes: data.order_notes || null,
        source: data.source || 'manual',
      })

      toast.success('Order created successfully')
      navigate(`/orders/${orderRes.data.data.id}`)
    } catch {
      toast.error('Failed to create order. Please verify extracted fields.')
    } finally {
      setCreating(false)
    }
  }

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'text-green-700 bg-green-50 border-green-200'
    if (score >= 0.5) return 'text-yellow-700 bg-yellow-50 border-yellow-200'
    return 'text-red-700 bg-red-50 border-red-200'
  }

  const getRiskBadge = (level: string) => {
    switch (level) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300'
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-300'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      default:
        return 'bg-emerald-100 text-emerald-800 border-emerald-300'
    }
  }

  const displayData = editing ? editedData : extracted

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Order Extraction"
        description="Hybrid regex + LLM extraction for Bengali, Banglish, and English messages with COD fraud risk scoring"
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
              Paste Customer Message
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder={EXAMPLE_TEXT}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="min-h-[300px] font-mono text-sm"
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setRawText(EXAMPLE_TEXT)}
              >
                Use Sample
              </Button>
              <Button
                onClick={handleExtract}
                disabled={extracting || !rawText.trim()}
                className="flex-1"
              >
                {extracting ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Extracting...</span>
                  </>
                ) : (
                  <>
                    <Bot className="mr-2 h-4 w-4" />
                    Extract &amp; Score Risk
                  </>
                )}
              </Button>
            </div>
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
            {!extracted || !displayData ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                <ScanLine className="mb-4 h-12 w-12 opacity-30" />
                <p>Paste a message on the left and click Extract to preview results.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className={getConfidenceColor(extracted.overall_confidence)}>
                    Confidence {Math.round(extracted.overall_confidence * 100)}%
                  </Badge>
                  <Badge variant="secondary" className="capitalize">
                    Source: {extracted.source}
                  </Badge>
                  <Badge variant="outline" className="font-mono text-xs">
                    {extracted.extraction_method}
                  </Badge>
                  {editing && (
                    <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                      Done Editing
                    </Button>
                  )}
                </div>

                {/* Risk Shield Panel */}
                {extracted.risk_assessment && (
                  <div className={`rounded-md border p-3 ${getRiskBadge(extracted.risk_assessment.level)}`}>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {extracted.risk_assessment.level === 'low' ? (
                          <ShieldCheck className="h-4 w-4" />
                        ) : (
                          <ShieldAlert className="h-4 w-4" />
                        )}
                        COD Risk Score: {extracted.risk_assessment.score}/100 (
                        {extracted.risk_assessment.level.toUpperCase()})
                      </span>
                    </div>
                    {extracted.risk_assessment.factors.length > 0 && (
                      <ul className="mt-1.5 list-disc pl-5 text-xs">
                        {extracted.risk_assessment.factors.map((f) => (
                          <li key={f.code}>{f.label} (+{f.points})</li>
                        ))}
                      </ul>
                    )}
                    {extracted.risk_assessment.recommendation && (
                      <p className="mt-1.5 text-xs opacity-90">
                        {extracted.risk_assessment.recommendation}
                      </p>
                    )}
                  </div>
                )}

                <Separator />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="flex items-center gap-1 text-xs text-muted-foreground">
                      <User className="h-3 w-3" /> Customer Name
                      {extracted.confidence_by_field.customer_name !== undefined && (
                        <span className="ml-auto font-mono text-[10px]">
                          {Math.round(extracted.confidence_by_field.customer_name * 100)}%
                        </span>
                      )}
                    </Label>
                    {editing ? (
                      <Input
                        value={displayData.customer_name || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, customer_name: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{displayData.customer_name || '—'}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="flex items-center text-xs text-muted-foreground">
                      Phone
                      {extracted.confidence_by_field.phone !== undefined && (
                        <span className="ml-auto font-mono text-[10px]">
                          {Math.round(extracted.confidence_by_field.phone * 100)}%
                        </span>
                      )}
                    </Label>
                    {editing ? (
                      <Input
                        value={displayData.phone || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, phone: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{displayData.phone || '—'}</p>
                    )}
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs text-muted-foreground">Address</Label>
                    {editing ? (
                      <Input
                        value={displayData.address || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, address: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{displayData.address || '—'}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">District</Label>
                    {editing ? (
                      <Input
                        value={displayData.district || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, district: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{displayData.district || '—'}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Product</Label>
                    {editing ? (
                      <Input
                        value={displayData.product_name || ''}
                        onChange={(e) =>
                          editedData && setEditedData({ ...editedData, product_name: e.target.value })
                        }
                      />
                    ) : (
                      <p className="font-medium">{displayData.product_name || '—'}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Quantity</Label>
                    {editing ? (
                      <Input
                        type="number"
                        value={displayData.quantity}
                        onChange={(e) =>
                          editedData &&
                          setEditedData({
                            ...editedData,
                            quantity: parseInt(e.target.value, 10) || 1,
                          })
                        }
                      />
                    ) : (
                      <p className="font-medium">{displayData.quantity}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Total Price (BDT)</Label>
                    {editing ? (
                      <Input
                        type="number"
                        value={displayData.price ?? ''}
                        onChange={(e) =>
                          editedData &&
                          setEditedData({
                            ...editedData,
                            price: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                      />
                    ) : (
                      <p className="font-medium">
                        {displayData.price !== null ? formatCurrency(displayData.price) : '—'}
                      </p>
                    )}
                  </div>
                </div>

                {!editing && (
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    <Edit3 className="mr-2 h-4 w-4" />
                    Edit Details
                  </Button>
                )}

                {extracted.existing_customer && (
                  <div className="flex items-start gap-3 rounded-md border border-yellow-200 bg-yellow-50 p-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-yellow-800">
                        Existing Customer Matched
                      </p>
                      <p className="text-xs text-yellow-700">
                        Order will link to <strong>{extracted.existing_customer.customer_name}</strong> (
                        {extracted.existing_customer.phone}).
                      </p>
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs text-yellow-800"
                        onClick={() => navigate(`/customers/${extracted.existing_customer?.id}`)}
                      >
                        View customer profile →
                      </Button>
                    </div>
                  </div>
                )}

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
