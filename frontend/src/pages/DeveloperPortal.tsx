import { useState, useEffect, useCallback } from 'react'
import { KeyRound, Plus, Copy, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { del, get, post } from '@/lib/api'
import type { ApiResponse } from '@/types'

interface ApiKeyRow {
  id: number
  name: string
  key_prefix: string
  scopes: string[]
  revoked_at?: string | null
  last_used_at?: string | null
}

interface WebhookRow {
  id: number
  name: string
  url: string
  events: string[]
  last_status_code?: number | null
  deliveries_count?: number
}

export function DeveloperPortal() {
  const [keys, setKeys] = useState<ApiKeyRow[]>([])
  const [hooks, setHooks] = useState<WebhookRow[]>([])
  const [keyName, setKeyName] = useState('')
  const [scopes, setScopes] = useState<string[]>(['orders:read', 'customers:read'])
  const [newPlainKey, setNewPlainKey] = useState<string | null>(null)
  const [hookName, setHookName] = useState('')
  const [hookUrl, setHookUrl] = useState('')

  const reload = useCallback(async () => {
    const [kRes, hRes] = await Promise.all([
      get<ApiResponse<ApiKeyRow[]>>('/developer/api-keys'),
      get<ApiResponse<WebhookRow[]>>('/developer/webhooks'),
    ])
    setKeys(kRes.data.data || [])
    setHooks(hRes.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      get<ApiResponse<ApiKeyRow[]>>('/developer/api-keys'),
      get<ApiResponse<WebhookRow[]>>('/developer/webhooks'),
    ]).then(([kRes, hRes]) => {
      if (active) {
        setKeys(kRes.data.data || [])
        setHooks(hRes.data.data || [])
      }
    })
    return () => {
      active = false
    }
  }, [])

  const toggleScope = (scope: string) =>
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]))

  const handleCreateKey = async () => {
    if (!keyName.trim() || scopes.length === 0) return
    const res = await post<ApiResponse<{ api_key: ApiKeyRow; plaintext_key: string }>>('/developer/api-keys', { name: keyName, scopes })
    setNewPlainKey(res.data.data.plaintext_key)
    setKeyName('')
    void reload()
  }

  const handleCreateHook = async () => {
    if (!hookName.trim() || !hookUrl.trim()) return
    await post('/developer/webhooks', { name: hookName, url: hookUrl, events: ['*'] })
    setHookName('')
    setHookUrl('')
    toast.success('Outbound webhook registered')
    void reload()
  }

  const handlePing = async (id: number) => {
    const res = await post<ApiResponse<{ success: boolean; status_code?: number }>>(`/developer/webhooks/${id}/ping`)
    toast.success(`Ping sent (HTTP ${res.data.data.status_code ?? 'error'})`)
    void reload()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer Portal"
        description="Manage scoped Public REST API keys (/api/v1/*) and HMAC-SHA256 outbound webhooks"
      />

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-4 w-4" /> Public API Keys</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1 space-y-1">
              <Label>Key Name</Label>
              <Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="e.g. Shopify Sync" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['orders:read', 'orders:write', 'customers:read'].map((s) => (
                <Badge key={s} variant={scopes.includes(s) ? 'default' : 'outline'} className="cursor-pointer" onClick={() => toggleScope(s)}>
                  {s}
                </Badge>
              ))}
            </div>
            <Button onClick={() => void handleCreateKey()}><Plus className="mr-1 h-4 w-4" /> Generate Key</Button>
          </div>

          <div className="divide-y text-sm">
            {keys.map((k) => (
              <div key={k.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium">{k.name} <span className="font-mono text-xs text-muted-foreground">({k.key_prefix}...)</span></p>
                  <div className="mt-1 flex gap-1">
                    {k.scopes.map((s) => <Badge key={s} variant="secondary" className="text-[10px]">{s}</Badge>)}
                    {k.revoked_at && <Badge variant="destructive" className="text-[10px]">Revoked</Badge>}
                  </div>
                </div>
                {!k.revoked_at && (
                  <Button size="sm" variant="outline" onClick={() => void del(`/developer/api-keys/${k.id}`).then(() => reload())}>
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Outbound Signed Webhooks</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input value={hookName} onChange={(e) => setHookName(e.target.value)} placeholder="Name (e.g. ERP Sync)" />
            <Input value={hookUrl} onChange={(e) => setHookUrl(e.target.value)} placeholder="https://example.com/webhooks/scrm" />
            <Button onClick={() => void handleCreateHook()}><Plus className="mr-1 h-4 w-4" /> Add Webhook</Button>
          </div>
          <div className="divide-y text-sm">
            {hooks.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="font-medium">{h.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{h.url} · Last HTTP: {h.last_status_code ?? '—'}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => void handlePing(h.id)}><Send className="mr-1 h-3 w-3" /> Test Ping</Button>
                  <Button size="icon" variant="ghost" onClick={() => void del(`/developer/webhooks/${h.id}`).then(() => reload())}>
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!newPlainKey} onOpenChange={(o) => !o && setNewPlainKey(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Copy Your API Key (Shown Once)</DialogTitle></DialogHeader>
          <div className="flex gap-2">
            <Input readOnly value={newPlainKey || ''} className="font-mono text-xs" />
            <Button size="icon" variant="outline" onClick={() => { if (newPlainKey) void navigator.clipboard.writeText(newPlainKey); toast.success('Copied!') }}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <DialogFooter><Button onClick={() => setNewPlainKey(null)}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
