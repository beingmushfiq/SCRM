import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post } from '@/lib/api'
import type { ApiResponse } from '@/types'

interface PlanInfo {
  id: string
  name: string
  price_usd: number
  seats: number
  monthly_orders: number
  ai_budget_usd: number
}

interface BillingOverview {
  current_plan: PlanInfo
  plans: PlanInfo[]
  usage: {
    seats: { used: number; limit: number; pct: number }
    monthly_orders: { used: number; limit: number; pct: number }
    ai_budget_usd: { used: number; limit: number; pct: number }
  }
  invoices: { id: number; plan: string; amount_usd: number; status: string; period_start: string; period_end: string }[]
}

export function BillingPage() {
  const [data, setData] = useState<BillingOverview | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    const res = await get<ApiResponse<BillingOverview>>('/billing')
    setData(res.data.data)
  }, [])

  useEffect(() => {
    let active = true
    get<ApiResponse<BillingOverview>>('/billing')
      .then((res) => {
        if (active) setData(res.data.data)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSwitch = async (planId: string) => {
    await post('/billing/upgrade', { plan: planId })
    toast.success(`Switched to ${planId} plan & generated invoice`)
    void reload()
  }

  if (loading || !data) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
  }

  const meters = [
    { label: 'Active Seats', ...data.usage.seats },
    { label: 'Orders This Month', ...data.usage.monthly_orders },
    { label: 'AI Budget (USD)', ...data.usage.ai_budget_usd },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Billing &amp; Usage Metering" description={`Current workspace plan: ${data.current_plan.name}`} />

      <div className="grid gap-4 md:grid-cols-3">
        {meters.map((m) => (
          <Card key={m.label}>
            <CardContent className="space-y-2 pt-6">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{m.label}</span>
                <span className="text-muted-foreground">{m.used} / {m.limit}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary transition-all" style={{ width: `${m.pct}%` }} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {data.plans.map((p) => {
          const isCurrent = p.id === data.current_plan.id
          return (
            <Card key={p.id} className={isCurrent ? 'border-primary ring-1 ring-primary' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{p.name}</CardTitle>
                  {isCurrent && <Badge>Current</Badge>}
                </div>
                <p className="text-2xl font-bold">${p.price_usd}<span className="text-xs font-normal text-muted-foreground">/mo</span></p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ul className="space-y-1 text-muted-foreground">
                  <li>{p.seats} team seats</li>
                  <li>{p.monthly_orders.toLocaleString()} orders/month</li>
                  <li>${p.ai_budget_usd} monthly AI budget</li>
                </ul>
                <Button className="w-full" variant={isCurrent ? 'secondary' : 'default'} disabled={isCurrent} onClick={() => void handleSwitch(p.id)}>
                  {isCurrent ? 'Active Plan' : `Switch to ${p.name}`}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {data.invoices.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Invoice History</CardTitle></CardHeader>
          <CardContent>
            <div className="divide-y text-sm">
              {data.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-medium capitalize">Invoice #{inv.id} · {inv.plan}</p>
                    <p className="text-xs text-muted-foreground">{inv.period_start.split('T')[0]} → {inv.period_end.split('T')[0]}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium">${Number(inv.amount_usd).toFixed(2)}</span>
                    <StatusBadge status={inv.status} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
