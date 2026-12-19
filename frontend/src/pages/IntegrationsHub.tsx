import { useState, useEffect, useCallback } from 'react'
import { Copy, Play, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post, put } from '@/lib/api'
import type { ApiResponse, IntegrationItem } from '@/types'

export function IntegrationsHub() {
  const [items, setItems] = useState<IntegrationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [secrets, setSecrets] = useState<Record<string, string>>({})

  const reload = useCallback(async () => {
    const res = await get<ApiResponse<IntegrationItem[]>>('/integrations')
    setItems(res.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    get<ApiResponse<IntegrationItem[]>>('/integrations')
      .then((res) => {
        if (active) setItems(res.data.data || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const updateIntegration = async (item: IntegrationItem, patch: Record<string, unknown>) => {
    try {
      await put(`/integrations/${item.category}/${item.provider}`, patch)
      toast.success(`${item.provider} updated`)
      void reload()
    } catch {
      toast.error(`Failed to update ${item.provider}`)
    }
  }

  const simulateEvent = async (item: IntegrationItem) => {
    try {
      const res = await post<ApiResponse<unknown>>(`/integrations/${item.category}/${item.provider}/test`)
      toast.success(res.data.message || 'Sandbox test passed')
    } catch {
      toast.error('Simulation failed')
    }
  }

  const copyUrl = (url: string) => {
    void navigator.clipboard.writeText(url)
    toast.success('Webhook URL copied')
  }

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations Hub"
        description="Configure encrypted API keys, toggle Sandbox/Live mode, copy tenant webhook URLs, and simulate events"
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const key = `${item.category}:${item.provider}`
          return (
            <Card key={key}>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base capitalize">{item.provider}</CardTitle>
                  <p className="text-xs capitalize text-muted-foreground">{item.category}</p>
                </div>
                <Badge variant={item.sandbox ? 'secondary' : 'default'}>
                  {item.sandbox ? 'Sandbox' : 'Live'}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-md border px-3 py-2">
                  <Label className="text-xs">Sandbox Mode</Label>
                  <Switch
                    checked={item.sandbox}
                    onCheckedChange={(checked) => void updateIntegration(item, { sandbox: checked })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Webhook URL</Label>
                  <div className="flex gap-1">
                    <Input readOnly value={item.webhook_url} className="font-mono text-[10px]" />
                    <Button size="icon" variant="outline" onClick={() => copyUrl(item.webhook_url)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Webhook Secret {item.has_webhook_secret ? '(set)' : ''}</Label>
                  <div className="flex gap-1">
                    <Input
                      type="password"
                      placeholder="Set or rotate secret"
                      value={secrets[key] || ''}
                      onChange={(e) => setSecrets({ ...secrets, [key]: e.target.value })}
                    />
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => void updateIntegration(item, { webhook_secret: secrets[key] })}
                    >
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <Button variant="secondary" size="sm" className="w-full" onClick={() => void simulateEvent(item)}>
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  {item.category === 'channel' ? 'Simulate Inbound Message' : 'Test Sandbox'}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
