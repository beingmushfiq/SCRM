import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bot, MessageSquare, Send, ScanLine, ShieldCheck, ShieldAlert, Clock, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post } from '@/lib/api'
import { getEcho } from '@/lib/echo'
import { useAuthStore } from '@/stores/authStore'
import type { ApiResponse, CannedResponse, Conversation, ConversationMessage, Customer, ExtractedOrder, Order, PaginatedResponse } from '@/types'

export function Inbox() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConv, setActiveConv] = useState<Conversation | null>(null)
  const [channel, setChannel] = useState('all')
  const [replyText, setReplyText] = useState('')
  const [aiDrafted, setAiDrafted] = useState(false)
  const [isInternal, setIsInternal] = useState(false)
  const [macros, setMacros] = useState<CannedResponse[]>([])
  const [kbSources, setKbSources] = useState<string[]>([])
  const [extracted, setExtracted] = useState<ExtractedOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)

  const refreshConversations = useCallback(async () => {
    const params: Record<string, string> = {}
    if (channel !== 'all') params.channel = channel
    const res = await get<ApiResponse<PaginatedResponse<Conversation>>>('/inbox/conversations', { params })
    setConversations(res.data.data.data || [])
  }, [channel])

  useEffect(() => {
    let active = true
    const params: Record<string, string> = {}
    if (channel !== 'all') params.channel = channel
    get<ApiResponse<PaginatedResponse<Conversation>>>('/inbox/conversations', { params })
      .then((res) => {
        if (active) setConversations(res.data.data.data || [])
      })
      .catch(() => {
        if (active) setConversations([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    get<ApiResponse<CannedResponse[]>>('/inbox/canned-responses')
      .then((res) => {
        if (active) setMacros(res.data.data || [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [channel])

  useEffect(() => {
    const echo = getEcho()
    const tenantId = user?.tenant_id
    if (!echo || !tenantId) return

    const ch = echo.private(`tenant.${tenantId}.inbox`)
    ch.listen('.inbox.message_created', (msg: ConversationMessage) => {
      setActiveConv((prev) =>
        prev && prev.id === msg.conversation_id
          ? { ...prev, messages: [...(prev.messages || []), msg] }
          : prev,
      )
      void refreshConversations()
    })

    return () => {
      echo.leave(`tenant.${tenantId}.inbox`)
    }
  }, [user?.tenant_id, refreshConversations])

  const openConversation = async (id: number) => {
    try {
      const res = await get<ApiResponse<Conversation>>(`/inbox/conversations/${id}`)
      setActiveConv(res.data.data)
      setExtracted(null)
      setAiDrafted(false)
    } catch {
      toast.error('Failed to open conversation')
    }
  }

  const handleReply = async () => {
    if (!activeConv || !replyText.trim()) return
    setWorking(true)
    try {
      const res = await post<ApiResponse<ConversationMessage>>(`/inbox/conversations/${activeConv.id}/reply`, {
        body: replyText,
        ai_generated: aiDrafted,
        is_internal: isInternal,
      })
      setActiveConv({
        ...activeConv,
        messages: [...(activeConv.messages || []), res.data.data],
      })
      setReplyText('')
      setAiDrafted(false)
      setKbSources([])
      void refreshConversations()
    } catch {
      toast.error('Failed to send reply')
    } finally {
      setWorking(false)
    }
  }

  const handleAiDraft = async () => {
    if (!activeConv) return
    setWorking(true)
    try {
      const res = await post<ApiResponse<{ draft: string; source: string; kb_sources?: { title: string }[] }>>(`/inbox/conversations/${activeConv.id}/ai-draft`)
      setReplyText(res.data.data.draft)
      setAiDrafted(true)
      setIsInternal(false)
      setKbSources((res.data.data.kb_sources || []).map((s) => s.title))
      toast.success(`RAG-grounded draft ready (${res.data.data.source})`)
    } catch {
      toast.error('Failed to draft reply')
    } finally {
      setWorking(false)
    }
  }

  const handleExtractOrder = async () => {
    if (!activeConv) return
    setWorking(true)
    try {
      const res = await post<ApiResponse<ExtractedOrder>>(`/inbox/conversations/${activeConv.id}/extract-order`)
      setExtracted(res.data.data)
      toast.success('Order extracted from thread')
    } catch {
      toast.error('Failed to extract order')
    } finally {
      setWorking(false)
    }
  }

  const handleCreateOrderFromThread = async () => {
    if (!extracted || !extracted.phone || !extracted.product_name) {
      toast.error('Phone and product name are required')
      return
    }
    setWorking(true)
    try {
      let customerId = extracted.existing_customer?.id
      if (!customerId) {
        const custRes = await post<ApiResponse<Customer>>('/customers', {
          customer_name: extracted.customer_name || activeConv?.contact_name || 'Chat Customer',
          phone: extracted.phone,
          address: extracted.address || null,
          district: extracted.district || null,
        })
        customerId = custRes.data.data.id
      }
      const ordRes = await post<ApiResponse<Order>>('/orders', {
        customer_id: customerId,
        product_name: extracted.product_name,
        quantity: extracted.quantity || 1,
        price: extracted.price ?? 0,
        source: activeConv?.channel === 'webchat' ? 'website' : activeConv?.channel || 'messenger',
      })
      toast.success(`Order #${ordRes.data.data.id} created`)
      navigate(`/orders/${ordRes.data.data.id}`)
    } catch {
      toast.error('Failed to create order')
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Omnichannel Inbox"
        description="Unified Messenger, WhatsApp, Instagram & Webchat with AI Reply Drafting and 1-Click Order Extraction"
      />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Pane: Conversations */}
        <Card className="lg:col-span-3">
          <CardHeader className="space-y-2 pb-3">
            <CardTitle className="text-sm">Threads</CardTitle>
            <div className="flex flex-wrap gap-1">
              {['all', 'messenger', 'whatsapp', 'instagram'].map((ch) => (
                <Button key={ch} size="sm" variant={channel === ch ? 'default' : 'outline'} className="h-7 px-2 text-xs capitalize" onClick={() => setChannel(ch)}>
                  {ch}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="max-h-[540px] space-y-1 overflow-y-auto p-2">
            {loading ? (
              <div className="flex justify-center py-8"><LoadingSpinner /></div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No conversations yet. Simulate one in Integrations Hub.
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => void openConversation(c.id)}
                  className={`w-full rounded-md border p-2.5 text-left transition-colors hover:bg-muted/50 ${activeConv?.id === c.id ? 'border-primary bg-muted/60' : 'border-transparent'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{c.contact_name || c.contact_handle}</span>
                    <Badge variant="secondary" className="text-[10px] capitalize">{c.channel}</Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{c.last_message_preview || 'No messages'}</p>
                  {c.sla_breached && (
                    <Badge variant="destructive" className="mt-1 gap-1 text-[9px]"><Clock className="h-2.5 w-2.5" /> SLA Breached</Badge>
                  )}
                  {!c.first_responded_at && c.first_response_due_at && !c.sla_breached && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-amber-600">
                      <Clock className="h-2.5 w-2.5" /> Reply due {new Date(c.first_response_due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Center Pane: Message Thread */}
        <Card className="flex flex-col lg:col-span-5">
          <CardHeader className="border-b pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MessageSquare className="h-4 w-4" />
              {activeConv ? `${activeConv.contact_name} (${activeConv.channel})` : 'Select a conversation'}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
            <div className="max-h-[420px] min-h-[300px] space-y-2 overflow-y-auto">
              {!activeConv ? (
                <p className="py-16 text-center text-sm text-muted-foreground">Pick a conversation from the left pane.</p>
              ) : (
                (activeConv.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                      m.is_internal
                        ? 'ml-auto border border-amber-300 bg-amber-50 text-amber-900'
                        : m.direction === 'outbound'
                          ? 'ml-auto bg-primary text-primary-foreground'
                          : 'bg-muted'
                    }`}
                  >
                    {m.is_internal && (
                      <p className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase"><Lock className="h-2.5 w-2.5" /> Internal Note</p>
                    )}
                    <p>{m.body}</p>
                    <p className="mt-1 text-[10px] opacity-70">
                      {new Date(m.created_at).toLocaleTimeString()} {m.ai_generated ? '· AI' : ''}
                    </p>
                  </div>
                ))
              )}
            </div>

            {activeConv && (
              <div className="space-y-2 border-t pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" disabled={working} onClick={() => void handleAiDraft()}>
                    <Bot className="mr-1 h-3.5 w-3.5" /> AI Draft Reply
                  </Button>
                  <Button size="sm" variant="outline" disabled={working} onClick={() => void handleExtractOrder()}>
                    <ScanLine className="mr-1 h-3.5 w-3.5" /> Extract Order
                  </Button>
                  <Button
                    size="sm"
                    variant={isInternal ? 'secondary' : 'ghost'}
                    onClick={() => setIsInternal((v) => !v)}
                  >
                    <Lock className="mr-1 h-3.5 w-3.5" /> {isInternal ? 'Internal Note ON' : 'Note'}
                  </Button>
                </div>
                {kbSources.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {kbSources.map((s, i) => <Badge key={i} variant="secondary" className="text-[10px]">RAG: {s}</Badge>)}
                  </div>
                )}
                {replyText.startsWith('/') && macros.length > 0 && (
                  <div className="flex flex-wrap gap-1 rounded border bg-muted/40 p-1.5">
                    {macros
                      .filter((m) => m.shortcut.includes(replyText.slice(1).toLowerCase()))
                      .map((m) => (
                        <Button key={m.id} size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => setReplyText(m.body)}>
                          /{m.shortcut}
                        </Button>
                      ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={isInternal ? 'Write a private team note...' : 'Type a reply or / for macros...'}
                    onKeyDown={(e) => e.key === 'Enter' && void handleReply()}
                  />
                  <Button disabled={working || !replyText.trim()} onClick={() => void handleReply()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Pane: Customer & AI Extraction */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b pb-3">
            <CardTitle className="text-sm">Order &amp; Risk Copilot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-4 text-sm">
            {!extracted ? (
              <p className="py-12 text-center text-xs text-muted-foreground">
                Click <strong>Extract Order</strong> in the chat thread to pull structured order fields &amp; COD risk score.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-md border p-2.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    {extracted.risk_assessment.level === 'low' ? <ShieldCheck className="h-4 w-4 text-emerald-600" /> : <ShieldAlert className="h-4 w-4 text-red-600" />}
                    Risk {extracted.risk_assessment.score}/100 ({extracted.risk_assessment.level})
                  </span>
                  <Badge variant="outline" className="text-[10px]">{extracted.extraction_method}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><p className="text-muted-foreground">Customer</p><p className="font-medium">{extracted.customer_name || '—'}</p></div>
                  <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{extracted.phone || '—'}</p></div>
                  <div className="col-span-2"><p className="text-muted-foreground">Address</p><p className="font-medium">{extracted.address || '—'} {extracted.district ? `(${extracted.district})` : ''}</p></div>
                  <div><p className="text-muted-foreground">Product</p><p className="font-medium">{extracted.product_name || '—'}</p></div>
                  <div><p className="text-muted-foreground">Qty / Total</p><p className="font-medium">{extracted.quantity} · ৳{extracted.price ?? 0}</p></div>
                </div>
                <Button className="w-full" disabled={working} onClick={() => void handleCreateOrderFromThread()}>
                  Create Order from Chat
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
