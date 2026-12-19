import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Phone, Calendar, Clock, Bot, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post, put } from '@/lib/api'
import type { ApiResponse, CallLog, CallStatus, Lead, LeadStatus } from '@/types'

const LEAD_STATUS_OPTIONS: LeadStatus[] = ['new', 'contacted', 'interested', 'confirmed', 'converted', 'rejected', 'follow_up']
const CALL_STATUS_OPTIONS: CallStatus[] = ['success', 'confirmed', 'follow_up', 'no_response', 'busy', 'rejected']

export function LeadDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [lead, setLead] = useState<Lead | null>(null)
  const [callLogs, setCallLogs] = useState<CallLog[]>([])
  const [loading, setLoading] = useState(true)
  const [callOpen, setCallOpen] = useState(false)
  const [followUpOpen, setFollowUpOpen] = useState(false)
  const [callDuration, setCallDuration] = useState('60')
  const [callStatus, setCallStatus] = useState<CallStatus>('success')
  const [remarks, setRemarks] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [followUpNotes, setFollowUpNotes] = useState('')
  const [analyzingLog, setAnalyzingLog] = useState<CallLog | null>(null)
  const [transcriptInput, setTranscriptInput] = useState('')
  const [analyzing, setAnalyzing] = useState(false)

  const fetchAll = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const [leadRes, callsRes] = await Promise.all([
        get<ApiResponse<Lead>>(`/leads/${id}`),
        get<ApiResponse<CallLog[]>>(`/leads/${id}/call-logs`),
      ])
      setLead(leadRes.data.data)
      setCallLogs(callsRes.data.data || [])
    } catch {
      toast.error('Failed to load lead details')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    let active = true
    Promise.all([
      get<ApiResponse<Lead>>(`/leads/${id}`),
      get<ApiResponse<CallLog[]>>(`/leads/${id}/call-logs`),
    ])
      .then(([leadRes, callsRes]) => {
        if (active) {
          setLead(leadRes.data.data)
          setCallLogs(callsRes.data.data || [])
        }
      })
      .catch(() => {
        if (active) toast.error('Failed to load lead details')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  const handleLogCall = async () => {
    if (!id) return
    try {
      await post(`/leads/${id}/log-call`, {
        call_date: new Date().toISOString(),
        call_duration: Number(callDuration) || 0,
        call_status: callStatus,
        remarks,
      })
      toast.success('Call logged')
      setCallOpen(false)
      setRemarks('')
      void fetchAll()
    } catch {
      toast.error('Failed to log call')
    }
  }

  const handleFollowUp = async () => {
    if (!id || !followUpDate) {
      toast.error('Please pick a follow-up date')
      return
    }
    try {
      await post(`/leads/${id}/follow-up`, {
        due_date: followUpDate,
        notes: followUpNotes,
      })
      toast.success('Follow-up task scheduled')
      setFollowUpOpen(false)
      setFollowUpDate('')
      setFollowUpNotes('')
      void fetchAll()
    } catch {
      toast.error('Failed to schedule follow-up')
    }
  }

  const handleStatusChange = async (status: LeadStatus) => {
    if (!id) return
    try {
      await put(`/leads/${id}`, { status })
      setLead((prev) => (prev ? { ...prev, status } : prev))
      toast.success(`Lead status updated to ${status}`)
    } catch {
      toast.error('Failed to update lead status')
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
  }

  if (!lead) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/leads')}><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
        <Card><CardContent className="py-12 text-center text-muted-foreground">Lead not found.</CardContent></Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={lead.name}
        description={`${lead.phone} · ${lead.product || 'No product specified'}`}
        breadcrumbs={[{ label: 'Leads', href: '/leads' }, { label: `#${lead.id}` }]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={lead.temperature === 'hot' ? 'destructive' : lead.temperature === 'warm' ? 'default' : 'secondary'}>
          Score: {lead.score ?? 0}/100 ({(lead.temperature ?? 'cold').toUpperCase()})
        </Badge>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            const res = await post<ApiResponse<Lead>>(`/leads/${lead.id}/score`)
            setLead(res.data.data)
            toast.success(`Lead scored: ${res.data.data.score}/100`)
          }}
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Rescore
        </Button>
        <Button onClick={() => setCallOpen(true)}><Phone className="mr-2 h-4 w-4" /> Log Call</Button>
        <Button variant="outline" onClick={() => setFollowUpOpen(true)}><Calendar className="mr-2 h-4 w-4" /> Schedule Follow-up</Button>
        <Select value={lead.status} onValueChange={(v) => void handleStatusChange(v as LeadStatus)}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {LEAD_STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader><CardTitle>Call History ({callLogs.length})</CardTitle></CardHeader>
        <CardContent>
          {callLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No calls logged yet.</p>
          ) : (
            <div className="divide-y">
              {callLogs.map((log) => (
                <div key={log.id} className="flex items-start justify-between py-3 text-sm">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={log.call_status} />
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" /> {log.call_duration}s
                      </span>
                    </div>
                    <p className="text-muted-foreground">{log.remarks || 'No remarks'}</p>
                    {log.ai_summary && (
                      <div className="mt-2 space-y-1 rounded-md border bg-muted/40 p-2 text-xs">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize">Sentiment: {log.sentiment}</Badge>
                          <span className="font-medium">AI Coaching Summary</span>
                        </div>
                        <p>{log.ai_summary}</p>
                        {log.objections && log.objections.length > 0 && (
                          <p className="text-amber-700">Objections: {log.objections.join(', ')}</p>
                        )}
                        {log.next_best_action && (
                          <p className="font-medium text-emerald-700">Next action: {log.next_best_action}</p>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {new Date(log.call_date).toLocaleString()} {log.telesales ? `· ${log.telesales.name}` : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAnalyzingLog(log)
                      setTranscriptInput(log.transcript || log.remarks || '')
                    }}
                  >
                    <Bot className="mr-1 h-3.5 w-3.5" /> AI Analyze
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={callOpen} onOpenChange={setCallOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log Call</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Call Status</Label>
              <Select value={callStatus} onValueChange={(v) => setCallStatus(v as CallStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CALL_STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Duration (seconds)</Label>
              <Input type="number" value={callDuration} onChange={(e) => setCallDuration(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Remarks</Label>
              <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Customer response notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCallOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleLogCall()}>Save Call</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={followUpOpen} onOpenChange={setFollowUpOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule Follow-up Task</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Due Date</Label>
              <Input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea value={followUpNotes} onChange={(e) => setFollowUpNotes(e.target.value)} placeholder="What to discuss..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFollowUpOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleFollowUp()}>Schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!analyzingLog} onOpenChange={(o) => !o && setAnalyzingLog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>AI Call Copilot Analysis</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Call Transcript or Detailed Notes</Label>
            <Textarea
              rows={6}
              value={transcriptInput}
              onChange={(e) => setTranscriptInput(e.target.value)}
              placeholder="Paste English, Bengali, or Banglish call transcript here..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAnalyzingLog(null)}>Cancel</Button>
            <Button
              disabled={analyzing}
              onClick={async () => {
                if (!analyzingLog) return
                setAnalyzing(true)
                try {
                  await post(`/call-logs/${analyzingLog.id}/analyze`, { transcript: transcriptInput })
                  toast.success('AI call analysis complete & lead rescored')
                  setAnalyzingLog(null)
                  void fetchAll()
                } catch {
                  toast.error('Failed to analyze call')
                } finally {
                  setAnalyzing(false)
                }
              }}
            >
              {analyzing ? 'Analyzing...' : 'Analyze with AI'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
