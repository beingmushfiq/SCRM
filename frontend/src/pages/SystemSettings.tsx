import { useState, useEffect, useCallback } from 'react'
import { Save } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { get, put } from '@/lib/api'
import type { Setting } from '@/types'

/* eslint-disable react-hooks/set-state-in-effect */

export function SystemSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('general')

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    try {
      const res = await get('/settings')
      const data = ((res.data as Record<string, unknown>).data ?? res.data) as Setting[]
      const mapped: Record<string, string> = {}
      data.forEach((s) => { mapped[s.key] = s.value })
      setSettings(mapped)
    } catch {
      toast.error('Failed to load settings')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const updateSetting = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const saveSettings = async (keys: string[]) => {
    setSaving(true)
    try {
      const promises = keys.map((key) =>
        put('/settings', { key, value: settings[key] ?? '' })
      )
      await Promise.all(promises)
      toast.success('Settings saved successfully')
    } catch {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        description="Configure system-wide settings"
        breadcrumbs={[
          { label: 'Settings', href: '/settings/config' },
          { label: 'Configuration' },
        ]}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="telesales">Telesales</TabsTrigger>
          <TabsTrigger value="fulfillment">Fulfillment</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Basic system configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="company_name">Company Name</Label>
                  <Input
                    id="company_name"
                    value={settings.company_name ?? ''}
                    onChange={(e) => updateSetting('company_name', e.target.value)}
                    placeholder="Enter company name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select
                    value={settings.timezone ?? 'Asia/Dhaka'}
                    onValueChange={(v) => updateSetting('timezone', v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Dhaka">Asia/Dhaka (GMT+6)</SelectItem>
                      <SelectItem value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</SelectItem>
                      <SelectItem value="Asia/Dubai">Asia/Dubai (GMT+4)</SelectItem>
                      <SelectItem value="Europe/London">Europe/London (GMT+0)</SelectItem>
                      <SelectItem value="America/New_York">America/New_York (GMT-5)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => saveSettings(['company_name', 'timezone'])} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Settings</CardTitle>
              <CardDescription>Configure attendance policies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="default_shift">Default Shift</Label>
                  <Select
                    value={settings.default_shift ?? 'morning'}
                    onValueChange={(v) => updateSetting('default_shift', v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">Morning (9:00 AM - 5:00 PM)</SelectItem>
                      <SelectItem value="afternoon">Afternoon (1:00 PM - 9:00 PM)</SelectItem>
                      <SelectItem value="evening">Evening (5:00 PM - 1:00 AM)</SelectItem>
                      <SelectItem value="night">Night (9:00 PM - 5:00 AM)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="grace_period">Grace Period (minutes)</Label>
                  <Input
                    id="grace_period"
                    type="number"
                    value={settings.grace_period ?? '15'}
                    onChange={(e) => updateSetting('grace_period', e.target.value)}
                    min="0"
                    max="60"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="min_hours">Minimum Hours for Full Day</Label>
                  <Input
                    id="min_hours"
                    type="number"
                    value={settings.min_hours ?? '8'}
                    onChange={(e) => updateSetting('min_hours', e.target.value)}
                    min="1"
                    max="24"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => saveSettings(['default_shift', 'grace_period', 'min_hours'])} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="telesales" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Telesales Settings</CardTitle>
              <CardDescription>Configure telesales targets and policies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="daily_target">Daily Call Target</Label>
                  <Input
                    id="daily_target"
                    type="number"
                    value={settings.daily_target ?? '50'}
                    onChange={(e) => updateSetting('daily_target', e.target.value)}
                    min="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="conversion_target">Monthly Conversion Target (%)</Label>
                  <Input
                    id="conversion_target"
                    type="number"
                    value={settings.conversion_target ?? '20'}
                    onChange={(e) => updateSetting('conversion_target', e.target.value)}
                    min="0"
                    max="100"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="follow_up_days">Follow-up Reminder (days)</Label>
                  <Input
                    id="follow_up_days"
                    type="number"
                    value={settings.follow_up_days ?? '3'}
                    onChange={(e) => updateSetting('follow_up_days', e.target.value)}
                    min="1"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => saveSettings(['daily_target', 'conversion_target', 'follow_up_days'])} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fulfillment" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Fulfillment Settings</CardTitle>
              <CardDescription>Configure order fulfillment options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-assign Orders</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically assign new orders to available fulfillment agents
                  </p>
                </div>
                <Switch
                  checked={settings.auto_assign === 'true'}
                  onCheckedChange={(checked) => updateSetting('auto_assign', String(checked))}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-confirm Payments</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically confirm orders with COD payments on delivery
                  </p>
                </div>
                <Switch
                  checked={settings.auto_confirm === 'true'}
                  onCheckedChange={(checked) => updateSetting('auto_confirm', String(checked))}
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="max_orders_per_agent">Max Orders Per Agent Per Day</Label>
                <Input
                  id="max_orders_per_agent"
                  type="number"
                  value={settings.max_orders_per_agent ?? '30'}
                  onChange={(e) => updateSetting('max_orders_per_agent', e.target.value)}
                  min="1"
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={() => saveSettings(['auto_assign', 'auto_confirm', 'max_orders_per_agent'])} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance Weights</CardTitle>
              <CardDescription>
                Configure the weight of each factor in the performance score calculation. Total should equal 100%.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { key: 'weight_orders', label: 'Orders Weight', description: 'Weight for completed orders metric' },
                { key: 'weight_attendance', label: 'Attendance Weight', description: 'Weight for attendance record metric' },
                { key: 'weight_return_rate', label: 'Return Rate Weight', description: 'Weight for low return rate metric' },
                { key: 'weight_tasks', label: 'Tasks Weight', description: 'Weight for task completion metric' },
              ].map((item) => {
                const value = parseInt(settings[item.key] ?? '25', 10)
                return (
                  <div key={item.key} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>{item.label}</Label>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                      <span className="text-lg font-bold">{value}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={value}
                      onChange={(e) => updateSetting(item.key, e.target.value)}
                      className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-muted accent-primary"
                    />
                  </div>
                )
              })}
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Total Weight:</span>
                <span className={`text-lg font-bold ${
                  (parseInt(settings.weight_orders ?? '25', 10) +
                    parseInt(settings.weight_attendance ?? '25', 10) +
                    parseInt(settings.weight_return_rate ?? '25', 10) +
                    parseInt(settings.weight_tasks ?? '25', 10)) === 100
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}>
                  {parseInt(settings.weight_orders ?? '25', 10) +
                    parseInt(settings.weight_attendance ?? '25', 10) +
                    parseInt(settings.weight_return_rate ?? '25', 10) +
                    parseInt(settings.weight_tasks ?? '25', 10)}%
                </span>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => saveSettings(['weight_orders', 'weight_attendance', 'weight_return_rate', 'weight_tasks'])}
                  disabled={saving}
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

