import { useState, useEffect, useCallback } from 'react'
import { Plus, Play, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { del, get, post, put } from '@/lib/api'
import type { ApiResponse, Workflow, WorkflowRun } from '@/types'

export function WorkflowsList() {
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [dryRunResult, setDryRunResult] = useState<WorkflowRun | null>(null)
  const [name, setName] = useState('')
  const [trigger, setTrigger] = useState('order.created')
  const [condField, setCondField] = useState('price')
  const [condOp, setCondOp] = useState('gte')
  const [condVal, setCondVal] = useState('1000')
  const [actionType, setActionType] = useState('start_cod_confirmation')

  const reload = useCallback(async () => {
    const res = await get<ApiResponse<Workflow[]>>('/workflows')
    setWorkflows(res.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    get<ApiResponse<Workflow[]>>('/workflows')
      .then((res) => {
        if (active) setWorkflows(res.data.data || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async () => {
    if (!name.trim()) {
      toast.error('Workflow name is required')
      return
    }
    try {
      await post('/workflows', {
        name,
        trigger_event: trigger,
        conditions: condField ? [{ field: condField, operator: condOp, value: condVal }] : [],
        actions: [{ type: actionType, config: { role: 'admin', title: name } }],
        is_active: true,
      })
      toast.success('Workflow created')
      setCreateOpen(false)
      setName('')
      void reload()
    } catch {
      toast.error('Failed to create workflow')
    }
  }

  const handleToggle = async (w: Workflow, is_active: boolean) => {
    await put(`/workflows/${w.id}`, { is_active })
    void reload()
  }

  const handleDryRun = async (w: Workflow) => {
    try {
      const res = await post<ApiResponse<WorkflowRun>>(`/workflows/${w.id}/dry-run`, {
        context: { entity_type: 'order', entity_id: 1, price: 1500, risk_score: 65, risk_level: 'high', source: 'messenger' },
      })
      setDryRunResult(res.data.data)
      toast.success('Dry-run executed (zero side effects)')
    } catch {
      toast.error('Dry-run failed')
    }
  }

  const handleDelete = async (id: number) => {
    await del(`/workflows/${id}`)
    toast.success('Workflow deleted')
    void reload()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow Automation"
        description="Structured Trigger → Conditions → Actions rules with dry-run testing"
        action={{
          label: 'New Workflow',
          onClick: () => setCreateOpen(true),
          icon: <Plus className="mr-2 h-4 w-4" />,
        }}
      />

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : workflows.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No automation rules yet. Click New Workflow to create your first rule.</CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {workflows.map((w) => (
            <Card key={w.id}>
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div>
                  <CardTitle className="text-base">{w.name}</CardTitle>
                  <Badge variant="outline" className="mt-1 font-mono text-[10px]">{w.trigger_event}</Badge>
                </div>
                <Switch checked={w.is_active} onCheckedChange={(v) => void handleToggle(w, v)} />
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="rounded bg-muted/50 p-2 font-mono">
                  IF {(w.conditions || []).map((c) => `${c.field} ${c.operator} ${c.value}`).join(' AND ') || 'always'}
                  {' → '}THEN {(w.actions || []).map((a) => a.type).join(', ')}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Runs: {w.run_count}</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => void handleDryRun(w)}>
                      <Play className="mr-1 h-3 w-3" /> Dry Run
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => void handleDelete(w.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Automation Workflow</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Auto-confirm high-value COD" /></div>
            <div className="space-y-1">
              <Label>Trigger Event</Label>
              <Select value={trigger} onValueChange={setTrigger}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="order.created">order.created</SelectItem>
                  <SelectItem value="order.high_risk">order.high_risk</SelectItem>
                  <SelectItem value="order.status_changed">order.status_changed</SelectItem>
                  <SelectItem value="lead.created">lead.created</SelectItem>
                  <SelectItem value="call.logged">call.logged</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1"><Label>Field</Label><Input value={condField} onChange={(e) => setCondField(e.target.value)} /></div>
              <div className="space-y-1">
                <Label>Operator</Label>
                <Select value={condOp} onValueChange={setCondOp}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gte">&gt;=</SelectItem>
                    <SelectItem value="gt">&gt;</SelectItem>
                    <SelectItem value="lte">&lt;=</SelectItem>
                    <SelectItem value="equals">equals</SelectItem>
                    <SelectItem value="contains">contains</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Value</Label><Input value={condVal} onChange={(e) => setCondVal(e.target.value)} /></div>
            </div>
            <div className="space-y-1">
              <Label>Action</Label>
              <Select value={actionType} onValueChange={setActionType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="start_cod_confirmation">Start AI COD Confirmation</SelectItem>
                  <SelectItem value="notify_role">Notify Admin</SelectItem>
                  <SelectItem value="create_task">Create Follow-up Task</SelectItem>
                  <SelectItem value="assign_least_loaded">Assign Least-Loaded Rep</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleCreate()}>Save Workflow</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!dryRunResult} onOpenChange={(o) => !o && setDryRunResult(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Dry-Run Trace ({dryRunResult?.status})</DialogTitle></DialogHeader>
          <pre className="max-h-[300px] overflow-auto rounded bg-muted p-3 text-xs">
            {JSON.stringify(dryRunResult?.actions_log, null, 2)}
          </pre>
          <DialogFooter><Button onClick={() => setDryRunResult(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
