import { useState, useEffect, useCallback } from 'react'
import { Bot, CheckCircle, XCircle, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post } from '@/lib/api'
import type { AiAgentSession, ApiResponse, PaginatedResponse } from '@/types'

export function AiAgentsList() {
  const [sessions, setSessions] = useState<AiAgentSession[]>([])
  const [loading, setLoading] = useState(true)
  const [replySession, setReplySession] = useState<AiAgentSession | null>(null)
  const [replyText, setReplyText] = useState('Yes confirm please')
  const [orderIdInput, setOrderIdInput] = useState('')
  const [startOpen, setStartOpen] = useState(false)

  const reload = useCallback(async () => {
    const res = await get<ApiResponse<PaginatedResponse<AiAgentSession>>>('/ai-agents/sessions')
    setSessions(res.data.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    get<ApiResponse<PaginatedResponse<AiAgentSession>>>('/ai-agents/sessions')
      .then((res) => {
        if (active) setSessions(res.data.data.data || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleStart = async () => {
    if (!orderIdInput) return
    try {
      await post(`/ai-agents/orders/${orderIdInput}/confirm`)
      toast.success('AI COD confirmation session started')
      setStartOpen(false)
      setOrderIdInput('')
      void reload()
    } catch {
      toast.error('Failed to start session (check order ID)')
    }
  }

  const handleSimulateReply = async () => {
    if (!replySession || !replyText.trim()) return
    try {
      const res = await post<ApiResponse<AiAgentSession>>(`/ai-agents/sessions/${replySession.id}/reply`, { text: replyText })
      toast.success(`Agent result: ${res.data.data.status}`)
      setReplySession(null)
      void reload()
    } catch {
      toast.error('Failed to process reply')
    }
  }

  const handleResolve = async (id: number, action: 'confirm' | 'cancel') => {
    await post(`/ai-agents/sessions/${id}/resolve`, { action })
    toast.success(`Escalation resolved as ${action}`)
    void reload()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Autonomous AI Agents"
        description="Supervised COD confirmation queue with confidence gates and human escalation"
        action={{
          label: 'Launch COD Agent',
          onClick: () => setStartOpen(true),
          icon: <Bot className="mr-2 h-4 w-4" />,
        }}
      />

      <Card>
        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : sessions.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No AI agent sessions yet. Launch one for any order ID.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="p-3">Session</th>
                  <th className="p-3">Order</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Confidence</th>
                  <th className="p-3">Last Message / Escalation</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-mono">#{s.id}</td>
                    <td className="p-3">Order #{s.order_id}</td>
                    <td className="p-3"><StatusBadge status={s.status} /></td>
                    <td className="p-3">
                      {s.confidence !== null && s.confidence !== undefined ? (
                        <Badge variant="outline">{Math.round(s.confidence * 100)}%</Badge>
                      ) : '—'}
                    </td>
                    <td className="max-w-[300px] p-3 text-xs text-muted-foreground">
                      <p className="truncate">{s.last_message || '—'}</p>
                      {s.escalation_reason && <p className="mt-1 font-medium text-red-600">{s.escalation_reason}</p>}
                    </td>
                    <td className="space-x-1 p-3 text-right">
                      {s.status === 'awaiting_reply' && (
                        <Button size="sm" variant="outline" onClick={() => setReplySession(s)}>
                          <MessageSquare className="mr-1 h-3 w-3" /> Simulate Reply
                        </Button>
                      )}
                      {s.status === 'escalated' && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => void handleResolve(s.id, 'confirm')}>
                            <CheckCircle className="mr-1 h-3 w-3" /> Confirm
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => void handleResolve(s.id, 'cancel')}>
                            <XCircle className="mr-1 h-3 w-3" /> Cancel
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={startOpen} onOpenChange={setStartOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Launch COD Confirmation Agent</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Order ID</Label>
            <Input type="number" value={orderIdInput} onChange={(e) => setOrderIdInput(e.target.value)} placeholder="e.g. 1" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStartOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleStart()}>Start Session</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!replySession} onOpenChange={(o) => !o && setReplySession(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Simulate Customer Reply (Session #{replySession?.id})</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Reply Text</Label>
            <Input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Try: 'confirm', 'cancel', or 'maybe tomorrow'" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplySession(null)}>Cancel</Button>
            <Button onClick={() => void handleSimulateReply()}>Process Reply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
