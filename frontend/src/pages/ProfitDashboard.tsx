import { useState, useEffect, useCallback } from 'react'
import { Plus, Trash2, TrendingUp } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { del, get, post } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { ApiResponse, PaginatedResponse } from '@/types'

interface ProfitSummary {
  gross_revenue: number
  delivered_revenue: number
  cogs: number
  delivery_cost: number
  return_losses: number
  ad_spend: number
  net_profit: number
  roas: number | null
  margin_pct: number
  breakdown: { label: string; amount: number }[]
}

interface AdSpendRow {
  id: number
  date: string
  platform: string
  campaign_name?: string | null
  amount: number
}

export function ProfitDashboard() {
  const [summary, setSummary] = useState<ProfitSummary | null>(null)
  const [ads, setAds] = useState<AdSpendRow[]>([])
  const [loading, setLoading] = useState(true)
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [platform, setPlatform] = useState('meta')
  const [campaign, setCampaign] = useState('')
  const [amount, setAmount] = useState('')

  const reload = useCallback(async () => {
    const [sRes, aRes] = await Promise.all([
      get<ApiResponse<ProfitSummary>>('/profit/summary'),
      get<ApiResponse<PaginatedResponse<AdSpendRow>>>('/profit/ad-spends'),
    ])
    setSummary(sRes.data.data)
    setAds(aRes.data.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      get<ApiResponse<ProfitSummary>>('/profit/summary'),
      get<ApiResponse<PaginatedResponse<AdSpendRow>>>('/profit/ad-spends'),
    ])
      .then(([sRes, aRes]) => {
        if (active) {
          setSummary(sRes.data.data)
          setAds(aRes.data.data.data || [])
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleAddSpend = async () => {
    if (!amount || Number(amount) <= 0) {
      toast.error('Enter a valid amount')
      return
    }
    await post('/profit/ad-spends', { date, platform, campaign_name: campaign || null, amount: Number(amount) })
    setAmount('')
    setCampaign('')
    toast.success('Ad spend recorded')
    void reload()
  }

  const handleDeleteSpend = async (id: number) => {
    await del(`/profit/ad-spends/${id}`)
    toast.success('Removed')
    void reload()
  }

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profit OS"
        description="True Net Profit = Delivered Revenue − COGS − Delivery − Return Losses − Ad Spend"
      />

      {summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Delivered Revenue</p><p className="text-2xl font-bold">{formatCurrency(summary.delivered_revenue)}</p></CardContent></Card>
            <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Total Costs + Ads</p><p className="text-2xl font-bold text-amber-600">{formatCurrency(summary.cogs + summary.delivery_cost + summary.return_losses + summary.ad_spend)}</p></CardContent></Card>
            <Card><CardContent className="pt-6"><p className="flex items-center gap-1 text-xs text-muted-foreground"><TrendingUp className="h-3.5 w-3.5" /> Net Profit</p><p className={`text-2xl font-bold ${summary.net_profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(summary.net_profit)}</p></CardContent></Card>
            <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">ROAS / Net Margin</p><p className="text-2xl font-bold">{summary.roas !== null ? `${summary.roas}x` : '—'} · {summary.margin_pct}%</p></CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Unit Economics Breakdown</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={summary.breakdown}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardHeader><CardTitle>Log Daily Ad Spend</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-5">
            <div className="space-y-1"><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div className="space-y-1">
              <Label>Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="meta">Meta Ads</SelectItem>
                  <SelectItem value="google">Google Ads</SelectItem>
                  <SelectItem value="tiktok">TikTok Ads</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Campaign</Label><Input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="Optional" /></div>
            <div className="space-y-1"><Label>Amount (BDT)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 2500" /></div>
            <div className="flex items-end"><Button className="w-full" onClick={() => void handleAddSpend()}><Plus className="mr-1.5 h-4 w-4" /> Add Spend</Button></div>
          </div>

          {ads.length > 0 && (
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left">
                    <th className="p-2">Date</th>
                    <th className="p-2">Platform</th>
                    <th className="p-2">Campaign</th>
                    <th className="p-2">Amount</th>
                    <th className="p-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {ads.map((a) => (
                    <tr key={a.id}>
                      <td className="p-2">{a.date.split('T')[0]}</td>
                      <td className="p-2 uppercase">{a.platform}</td>
                      <td className="p-2">{a.campaign_name || '—'}</td>
                      <td className="p-2 font-medium">{formatCurrency(Number(a.amount))}</td>
                      <td className="p-2 text-right">
                        <Button size="icon" variant="ghost" onClick={() => void handleDeleteSpend(a.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
