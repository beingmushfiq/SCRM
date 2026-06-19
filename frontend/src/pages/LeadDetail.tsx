import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Phone,
  Calendar,
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  PhoneOff,
  PhoneIncoming,
  Loader2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post, put } from '@/lib/api'
import type {
  Lead,
  CallLog,
  CallStatus,
  LeadStatus,
  ApiResponse,
} from '@/types'

const logCallSchema = z.object({
  callDuration: z.string().min(1, 'Duration is required'),
  callStatus: z.string().min(1, 'Call status is required'),
  remarks: z.string().optional(),
})

type LogCallFormData = z.infer<typeof logCallSchema>

const followUpSchema = z.object({
  followUpDate: z.string().min(1, 'Follow-up date is required'),
  notes: z.string().optional(),
})

type FollowUpFormData = z.infer<typeof followUpSchema>

const CALL_STATUS_OPTIONS: { value: CallStatus; label: string; icon: React.ReactNode }[] = [
  { value: 'success', label: 'Success', icon: <CheckCircle className="h-4 w-4 text-green-600" /> },
  { value: 'confirmed', label: 'Confirmed', icon: <CheckCircle className="h-4 w-4 text-emerald-600" /> },
  { value: 'rejected', label: 'Rejected', icon: <XCircle className="h-4 w-4 text-red-600" /> },
  { value: 'no_response', label: 'No Response', icon: <PhoneOff className="h-4 w-4 text-yellow-600" /> },
  { value: 'busy', label: 'Busy', icon: <PhoneIncoming className="h-4 w-4 text-orange-600" /> },
  { value: 'follow_up', label: 'Follow Up', icon: <Clock className="h-4 w-4 text-blue-600" /> },
]

const PLACEHOLDER_LEAD: Lead = {
  id: '1',
  name: 'Rahim Uddin',
  phone: '01712345678',
  product: 'Premium Package',
  status: 'contacted',
  assignedTo: 'user-1',
  createdAt: '2026-06-18T10:00:00Z',
  updatedAt: '2026-06-18T10:00:00Z',
}

const PLACEHOLDER_CALLS: CallLog[] = [
  {
    id: 'c1',
    leadId: '1',
    telesalesId: 'user-1',
    callDate: '2026-06-18T14:30:00Z',
    callDuration: 180,
    callStatus: 'success',
    remarks: 'Customer interested in premium features. Will follow up tomorrow.',
    createdAt: '2026-06-18T14:30:00Z',
  },
  {
    id: 'c2',
    leadId: '1',
    telesalesId: 'user-1',
    callDate: '2026-06-17T10:15:00Z',
    callDuration: 45,
    callStatus: 'no_response',
    remarks: 'Customer did not pick up.',
    createdAt: '2026-06-17T10:15:00Z',
  },
  {
    id: 'c3',
    leadId: '1',
    telesalesId: 'user-1',
    callDate: '2026-06-16T16:00:00Z',
    callDuration: 300,
    callStatus: 'confirmed',
    remarks: 'Customer confirmed order for 2 units.',
    createdAt: '2026-06-16T16:00:00Z',
  },
]

const STATUS_FLOW: LeadStatus[] = ['new', 'contacted', 'interested', 'confirmed', 'converted']

export function LeadDetail() {
  const { id } = useParams<{ id: string }>()
  const [lead, setLead] = useState<Lead>(PLACEHOLDER_LEAD)
  const [callLogs, setCallLogs] = useState<CallLog[]>(PLACEHOLDER_CALLS)
  const [loading, setLoading] = useState(true)
  const [logCallDialogOpen, setLogCallDialogOpen] = useState(false)
  const [followUpDialogOpen, setFollowUpDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const logCallForm = useForm<LogCallFormData>({
    resolver: zodResolver(logCallSchema),
    defaultValues: {
      callDuration: '',
      callStatus: '',
      remarks: '',
    },
  })

  const followUpForm = useForm<FollowUpFormData>({
    resolver: zodResolver(followUpSchema),
    defaultValues: {
      followUpDate: '',
      notes: '',
    },
  })

  const fetchLead = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const res = await get<ApiResponse<Lead>>(`/leads/${id}`)
      setLead(res.data.data)
    } catch {
      // Use placeholder
    } finally {
      setLoading(false)
    }
  }, [id])

  const fetchCallLogs = useCallback(async () => {
    if (!id) return
    try {
      const res = await get<ApiResponse<CallLog[]>>(`/leads/${id}/calls`)
      setCallLogs(res.data.data)
    } catch {
      // Use placeholder
    }
  }, [id])

  useEffect(() => {
    fetchLead()
    fetchCallLogs()
  }, [fetchLead, fetchCallLogs])

  const handleLogCall = async (data: LogCallFormData) => {
    setSubmitting(true)
    try {
      const durationParts = data.callDuration.split(':')
      const durationSeconds =
        durationParts.length === 2
          ? parseInt(durationParts[0]) * 60 + parseInt(durationParts[1])
          : parseInt(data.callDuration) || 0

      const payload = {
        callDuration: durationSeconds,
        callStatus: data.callStatus,
        remarks: data.remarks || '',
      }

      await post(`/leads/${id}/calls`, payload)

      const newCall: CallLog = {
        id: `c-${Date.now()}`,
        leadId: id || '',
        telesalesId: 'user-1',
        callDate: new Date().toISOString(),
        callDuration: durationSeconds,
        callStatus: data.callStatus as CallStatus,
        remarks: data.remarks || '',
        createdAt: new Date().toISOString(),
      }
      setCallLogs((prev) => [newCall, ...prev])
      toast.success('Call logged successfully')
      setLogCallDialogOpen(false)
      logCallForm.reset()
    } catch {
      toast.error('Failed to log call')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusUpdate = async (newStatus: LeadStatus) => {
    try {
      await put(`/leads/${id}`, { status: newStatus })
      setLead((prev) => ({ ...prev, status: newStatus, updatedAt: new Date().toISOString() }))
      toast.success(`Lead status updated to ${newStatus}`)
    } catch {
      toast.error('Failed to update status')
    }
  }

  const handleScheduleFollowUp = async (data: FollowUpFormData) => {
    try {
      await post(`/leads/${id}/follow-up`, {
        followUpDate: data.followUpDate,
        notes: data.notes,
      })
      toast.success('Follow-up scheduled successfully')
      setFollowUpDialogOpen(false)
      followUpForm.reset()
    } catch {
      toast.error('Failed to schedule follow-up')
    }
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${String(secs).padStart(2, '0')}`
  }

  const getCallStatusIcon = (status: CallStatus) => {
    const option = CALL_STATUS_OPTIONS.find((o) => o.value === status)
    return option?.icon || <Phone className="h-4 w-4" />
  }

  const currentStatusIndex = STATUS_FLOW.indexOf(lead.status)

  const callColumns = [
    {
      key: 'callDate',
      header: 'Date',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return new Date(call.callDate).toLocaleString()
      },
    },
    {
      key: 'callDuration',
      header: 'Duration',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return formatDuration(call.callDuration)
      },
    },
    {
      key: 'callStatus',
      header: 'Status',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return (
          <div className="flex items-center gap-2">
            {getCallStatusIcon(call.callStatus)}
            <span className="capitalize">{call.callStatus.replace('_', ' ')}</span>
          </div>
        )
      },
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (row: Record<string, unknown>) => {
        const call = row as unknown as CallLog
        return (
          <p className="max-w-[300px] truncate text-sm text-muted-foreground">
            {call.remarks || '-'}
          </p>
        )
      },
    },
  ]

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
        title={lead.name}
        breadcrumbs={[
          { label: 'Leads', href: '/leads' },
          { label: lead.name },
        ]}
        action={{
          label: 'Back to Leads',
          onClick: () => (window.location.href = '/leads'),
          icon: <ArrowLeft className="mr-2 h-4 w-4" />,
        }}
      />

      {/* Lead Info Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Lead Information</CardTitle>
            <StatusBadge status={lead.status} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Name</p>
              <p className="text-sm">{lead.name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Phone</p>
              <p className="text-sm">{lead.phone}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Product</p>
              <p className="text-sm">{lead.product}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Created</p>
              <p className="text-sm">{new Date(lead.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Status Progress Bar */}
          <div className="mt-6">
            <p className="mb-2 text-sm font-medium text-muted-foreground">Status Progress</p>
            <div className="flex items-center gap-1">
              {STATUS_FLOW.map((status, index) => (
                <div key={status} className="flex items-center">
                  <button
                    onClick={() => handleStatusUpdate(status)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      index <= currentStatusIndex
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
                  </button>
                  {index < STATUS_FLOW.length - 1 && (
                    <div
                      className={`mx-1 h-px w-4 ${
                        index < currentStatusIndex ? 'bg-primary' : 'bg-muted'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => setLogCallDialogOpen(true)}>
              <Phone className="mr-2 h-4 w-4" />
              Log Call
            </Button>
            <Button variant="outline" onClick={() => setFollowUpDialogOpen(true)}>
              <Calendar className="mr-2 h-4 w-4" />
              Schedule Follow-up
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Call Logs Section */}
      <Tabs defaultValue="calls">
        <TabsList>
          <TabsTrigger value="calls">
            Call Logs ({callLogs.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="calls">
          <Card className="p-0 overflow-hidden">
            <DataTable
              columns={callColumns}
              data={callLogs as unknown as Record<string, unknown>[]}
              emptyMessage="No call logs yet. Click 'Log Call' to add one."
            />
          </Card>
        </TabsContent>
      </Tabs>

      {/* Log Call Dialog */}
      <Dialog open={logCallDialogOpen} onOpenChange={setLogCallDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Call</DialogTitle>
            <DialogDescription>
              Record the details of your call with {lead.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={logCallForm.handleSubmit(handleLogCall)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="callDuration">Duration (MM:SS)</Label>
              <Input
                id="callDuration"
                placeholder="e.g., 3:45"
                {...logCallForm.register('callDuration')}
              />
              {logCallForm.formState.errors.callDuration && (
                <p className="text-sm text-destructive">
                  {logCallForm.formState.errors.callDuration.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="callStatus">Call Status</Label>
              <Select
                value={logCallForm.watch('callStatus')}
                onValueChange={(value) => logCallForm.setValue('callStatus', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select call outcome" />
                </SelectTrigger>
                <SelectContent>
                  {CALL_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        {opt.icon}
                        {opt.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {logCallForm.formState.errors.callStatus && (
                <p className="text-sm text-destructive">
                  {logCallForm.formState.errors.callStatus.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Textarea
                id="remarks"
                placeholder="Notes about the call..."
                rows={3}
                {...logCallForm.register('remarks')}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLogCallDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Call
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Follow-up Scheduling Dialog */}
      <Dialog open={followUpDialogOpen} onOpenChange={setFollowUpDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Follow-up</DialogTitle>
            <DialogDescription>
              Set a follow-up reminder for {lead.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={followUpForm.handleSubmit(handleScheduleFollowUp)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="followUpDate">Follow-up Date & Time</Label>
              <Input
                id="followUpDate"
                type="datetime-local"
                {...followUpForm.register('followUpDate')}
              />
              {followUpForm.formState.errors.followUpDate && (
                <p className="text-sm text-destructive">
                  {followUpForm.formState.errors.followUpDate.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="followUpNotes">Notes</Label>
              <Textarea
                id="followUpNotes"
                placeholder="What needs to be discussed..."
                rows={3}
                {...followUpForm.register('notes')}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFollowUpDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Schedule</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
