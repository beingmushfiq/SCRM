import { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { PaginatedResponse, Payment } from '@/types'

interface PaymentResponse {
  success: boolean
  data: PaginatedResponse<Payment>
  summary: {
    total_amount: number
    paid_amount: number
    pending_amount: number
    reconciled_amount: number
  }
}

export function PaymentsList() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [summary, setSummary] = useState<PaymentResponse['summary'] | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    const res = await get<PaymentResponse>('/payments')
    setPayments(res.data.data.data || [])
    setSummary(res.data.summary)
  }, [])

  useEffect(() => {
    let active = true
    get<PaymentResponse>('/payments')
      .then((res) => {
        if (active) {
          setPayments(res.data.data.data || [])
          setSummary(res.data.summary)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleReconcile = async (id: number) => {
    try {
      await post(`/payments/${id}/reconcile`)
      toast.success(`Payment #${id} reconciled`)
      void reload()
    } catch {
      toast.error('Failed to reconcile payment (Admin required)')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments &amp; COD Reconciliation"
        description="Track bKash, Nagad, SSLCommerz links and settle COD collections"
      />

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Total Logged</p><p className="text-2xl font-bold">{formatCurrency(summary.total_amount)}</p></CardContent></Card>
          <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Pending</p><p className="text-2xl font-bold text-amber-600">{formatCurrency(summary.pending_amount)}</p></CardContent></Card>
          <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Paid</p><p className="text-2xl font-bold text-blue-600">{formatCurrency(summary.paid_amount)}</p></CardContent></Card>
          <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Reconciled</p><p className="text-2xl font-bold text-emerald-600">{formatCurrency(summary.reconciled_amount)}</p></CardContent></Card>
        </div>
      )}

      <Card>
        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : payments.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No payment records yet. Generate a payment link from any Order Detail page.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="p-3">ID</th>
                  <th className="p-3">Order</th>
                  <th className="p-3">Provider</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono">#{p.id}</td>
                    <td className="p-3">Order #{p.order_id}</td>
                    <td className="p-3">
                      <Badge variant="outline" className="uppercase">{p.provider}</Badge>
                      {p.is_sandbox && <Badge variant="secondary" className="ml-1 text-[10px]">Sandbox</Badge>}
                    </td>
                    <td className="p-3 capitalize">{p.type.replace('_', ' ')}</td>
                    <td className="p-3 font-medium">{formatCurrency(Number(p.amount))}</td>
                    <td className="p-3"><StatusBadge status={p.status} /></td>
                    <td className="space-x-2 p-3 text-right">
                      {p.payment_url && (
                        <a href={p.payment_url} target="_blank" rel="noreferrer" className="inline-flex items-center text-xs text-primary hover:underline">
                          Link <ExternalLink className="ml-1 h-3 w-3" />
                        </a>
                      )}
                      {p.status !== 'reconciled' && (
                        <Button size="sm" variant="outline" onClick={() => void handleReconcile(p.id)}>
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Reconcile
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
    </div>
  )
}
