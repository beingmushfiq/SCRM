import { useState, useEffect, useCallback } from 'react'
import { Save, Loader2, Bot } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { get, put } from '@/lib/api'
import type { AiProviderConfig, AiUsageLog, ApiResponse, Setting } from '@/types'

interface AiDashboard {
  monthly_budget_usd: number
  monthly_spent_usd: number
  monthly_requests: number
  monthly_input_tokens: number
  monthly_output_tokens: number
  providers: AiProviderConfig[]
  recent_logs: AiUsageLog[]
}

export function SystemSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [ai, setAi] = useState<AiDashboard | null>(null)
  const [aiProvider, setAiProvider] = useState<'gemini' | 'openai' | 'anthropic' | 'ollama'>('gemini')
  const [aiModel, setAiModel] = useState('gemini-2.5-flash')
  const [aiKey, setAiKey] = useState('')
  const [aiBudget, setAiBudget] = useState('25')

  const fetchAi = useCallback(async () => {
    try {
      const res = await get<ApiResponse<AiDashboard>>('/settings/ai')
      setAi(res.data.data)
      setAiBudget(String(res.data.data.monthly_budget_usd ?? 0))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    let active = true
    get<ApiResponse<Setting[]>>('/settings')
      .then((res) => {
        if (!active) return
        const map: Record<string, string> = {}
        for (const s of res.data.data || []) {
          map[s.key] = s.value ?? ''
        }
        setSettings(map)
      })
      .catch(() => {
        if (active) toast.error('Failed to load settings')
      })
    get<ApiResponse<AiDashboard>>('/settings/ai')
      .then((res) => {
        if (!active) return
        setAi(res.data.data)
        setAiBudget(String(res.data.data.monthly_budget_usd ?? 0))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const saveGroup = async (group: string, keys: string[]) => {
    setSaving(true)
    try {
      await put('/settings', {
        settings: keys.map((key) => ({ key, value: settings[key] ?? '', group })),
      })
      toast.success('Settings saved')
    } catch {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const saveAiConfig = async () => {
    setSaving(true)
    try {
      await put('/settings/ai', {
        monthly_budget_usd: Number(aiBudget) || 0,
        provider: aiProvider,
        model: aiModel,
        ...(aiKey ? { api_key: aiKey } : {}),
        is_default: true,
        is_active: true,
      })
      setAiKey('')
      toast.success('AI Gateway configuration saved')
      void fetchAi()
    } catch {
      toast.error('Failed to save AI configuration')
    } finally {
      setSaving(false)
    }
  }

  const updateField = (key: string, value: string) =>
    setSettings((prev) => ({ ...prev, [key]: value }))

  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Workspace configuration, attendance rules, and AI Gateway telemetry" />

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="ai" className="gap-1.5">
            <Bot className="h-4 w-4" /> AI Gateway
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-4">
          <Card>
            <CardHeader><CardTitle>General Settings</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Company Name</Label>
                  <Input value={settings.company_name ?? ''} onChange={(e) => updateField('company_name', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Currency</Label>
                  <Input value={settings.currency ?? 'BDT'} onChange={(e) => updateField('currency', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Timezone</Label>
                  <Input value={settings.timezone ?? 'Asia/Dhaka'} onChange={(e) => updateField('timezone', e.target.value)} />
                </div>
                <div className="flex items-center justify-between rounded-md border p-3">
                  <Label>Auto-assign Orders</Label>
                  <Switch
                    checked={settings.order_auto_assign === 'true'}
                    onCheckedChange={(v) => updateField('order_auto_assign', String(v))}
                  />
                </div>
              </div>
              <Button disabled={saving} onClick={() => void saveGroup('general', ['company_name', 'currency', 'timezone', 'order_auto_assign'])}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save General
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Attendance Rules</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Shift Start (HH:MM)</Label>
                  <Input value={settings.shift_start_time ?? '09:00'} onChange={(e) => updateField('shift_start_time', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Late Threshold (minutes)</Label>
                  <Input type="number" value={settings.late_threshold_minutes ?? '15'} onChange={(e) => updateField('late_threshold_minutes', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Min Working Hours</Label>
                  <Input type="number" value={settings.min_working_hours ?? '6'} onChange={(e) => updateField('min_working_hours', e.target.value)} />
                </div>
              </div>
              <Button disabled={saving} onClick={() => void saveGroup('attendance', ['shift_start_time', 'late_threshold_minutes', 'min_working_hours'])}>
                <Save className="mr-2 h-4 w-4" /> Save Attendance
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="mt-4 space-y-4">
          {ai && (
            <div className="grid gap-4 sm:grid-cols-4">
              <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Spent / Budget</p><p className="text-xl font-bold">${ai.monthly_spent_usd.toFixed(4)} / ${ai.monthly_budget_usd.toFixed(2)}</p></CardContent></Card>
              <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Requests (Month)</p><p className="text-xl font-bold">{ai.monthly_requests}</p></CardContent></Card>
              <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Input Tokens</p><p className="text-xl font-bold">{ai.monthly_input_tokens.toLocaleString()}</p></CardContent></Card>
              <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">Output Tokens</p><p className="text-xl font-bold">{ai.monthly_output_tokens.toLocaleString()}</p></CardContent></Card>
            </div>
          )}

          <Card>
            <CardHeader><CardTitle>Configure LLM Provider</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                  <Label>Provider</Label>
                  <Select value={aiProvider} onValueChange={(v) => setAiProvider(v as typeof aiProvider)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gemini">Google Gemini</SelectItem>
                      <SelectItem value="openai">OpenAI</SelectItem>
                      <SelectItem value="anthropic">Anthropic</SelectItem>
                      <SelectItem value="ollama">Ollama (Local)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Model</Label>
                  <Input value={aiModel} onChange={(e) => setAiModel(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>API Key (encrypted at rest)</Label>
                  <Input type="password" value={aiKey} onChange={(e) => setAiKey(e.target.value)} placeholder="Leave blank to keep existing" />
                </div>
                <div className="space-y-1">
                  <Label>Monthly Budget (USD)</Label>
                  <Input type="number" value={aiBudget} onChange={(e) => setAiBudget(e.target.value)} />
                </div>
              </div>
              <Button disabled={saving} onClick={() => void saveAiConfig()}>
                <Save className="mr-2 h-4 w-4" /> Save AI Gateway Config
              </Button>

              {ai && ai.providers.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {ai.providers.map((p) => (
                    <Badge key={p.id} variant={p.is_default ? 'default' : 'secondary'}>
                      {p.provider} / {p.model} {p.has_api_key ? '(key set)' : '(no key)'}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
