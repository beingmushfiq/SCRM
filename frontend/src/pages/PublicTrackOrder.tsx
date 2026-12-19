import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Package, Truck, Search, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { get, post } from '@/lib/api'
import type { ApiResponse } from '@/types'

interface TrackingInfo {
  order_id: number
  product_name: string
  quantity: number
  cod_amount: number
  status: string
  district?: string | null
  merchant_name: string
  courier?: { provider: string; tracking_code: string; status: string } | null
  timeline: { status: string; at: string }[]
  can_request_change: boolean
}

export function PublicTrackOrder() {
  const { code: routeCode } = useParams<{ code?: string }>()
  const [code, setCode] = useState(routeCode || '')
  const [last4, setLast4] = useState('')
  const [result, setResult] = useState<TrackingInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reqType, setReqType] = useState<'address_fix' | 'cancel_request' | null>(null)
  const [reqAddress, setReqAddress] = useState('')
  const [reqReason, setReqReason] = useState('')

  const handleLookup = async () => {
    setError(null)
    try {
      const res = await get<ApiResponse<TrackingInfo>>('/public/track', { params: { code: code.trim(), phone_last4: last4.trim() } })
      setResult(res.data.data)
    } catch {
      setResult(null)
      setError('No matching order found. Verify your Tracking Code / Order ID and last 4 phone digits.')
    }
  }

  const handleSubmitRequest = async () => {
    if (!reqType) return
    try {
      await post('/public/track/request', {
        code: code.trim(),
        phone_last4: last4.trim(),
        type: reqType,
        requested_address: reqAddress || null,
        reason: reqReason || null,
      })
      toast.success('Request sent to our support team!')
      setReqType(null)
      setReqAddress('')
      setReqReason('')
    } catch {
      toast.error('Failed to submit request')
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-xl space-y-6">
        <div className="text-center">
          <Package className="mx-auto mb-2 h-10 w-10 text-primary" />
          <h1 className="text-2xl font-bold">Track Your Order</h1>
          <p className="text-sm text-muted-foreground">Enter your tracking code (or Order ID) and last 4 digits of your phone number</p>
        </div>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <Label>Tracking Code or Order ID</Label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. SF-SBX-... or 1" />
              </div>
              <div className="space-y-1">
                <Label>Phone Last 4</Label>
                <Input maxLength={4} value={last4} onChange={(e) => setLast4(e.target.value)} placeholder="5678" />
              </div>
            </div>
            <Button className="w-full" onClick={() => void handleLookup()}>
              <Search className="mr-2 h-4 w-4" /> Track Order
            </Button>
            {error && <p className="flex items-center gap-1.5 text-xs text-red-600"><AlertCircle className="h-3.5 w-3.5" /> {error}</p>}
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{result.merchant_name} — Order #{result.order_id}</CardTitle>
                <Badge className="capitalize">{result.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><p className="text-xs text-muted-foreground">Product</p><p className="font-medium">{result.product_name} (Qty {result.quantity})</p></div>
                <div><p className="text-xs text-muted-foreground">COD Amount</p><p className="font-medium">৳{result.cod_amount.toLocaleString()}</p></div>
                {result.courier && (
                  <div className="col-span-2 flex items-center gap-2 rounded bg-muted p-2 text-xs">
                    <Truck className="h-4 w-4" />
                    <span className="uppercase">{result.courier.provider}</span>
                    <span className="font-mono font-semibold">{result.courier.tracking_code}</span>
                    <Badge variant="outline" className="ml-auto">{result.courier.status}</Badge>
                  </div>
                )}
              </div>

              {result.timeline.length > 0 && (
                <div className="space-y-2 border-t pt-3">
                  <p className="text-xs font-semibold text-muted-foreground">Status Timeline</p>
                  {result.timeline.map((t, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="font-medium capitalize">{t.status}</span>
                      <span className="text-muted-foreground">{new Date(t.at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}

              {result.can_request_change && (
                <div className="flex gap-2 border-t pt-3">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setReqType('address_fix')}>
                    Request Address Fix
                  </Button>
                  <Button size="sm" variant="destructive" className="flex-1" onClick={() => setReqType('cancel_request')}>
                    Request Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={!!reqType} onOpenChange={(o) => !o && setReqType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{reqType === 'address_fix' ? 'Request Address Update' : 'Request Order Cancellation'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {reqType === 'address_fix' && (
              <div className="space-y-1">
                <Label>Corrected Delivery Address</Label>
                <Textarea value={reqAddress} onChange={(e) => setReqAddress(e.target.value)} placeholder="House, Road, Area, District..." />
              </div>
            )}
            <div className="space-y-1">
              <Label>Reason / Note</Label>
              <Textarea value={reqReason} onChange={(e) => setReqReason(e.target.value)} placeholder="Optional note for our support team..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReqType(null)}>Cancel</Button>
            <Button onClick={() => void handleSubmitRequest()}>Submit Request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
