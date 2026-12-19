import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle, Play, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post } from '@/lib/api'
import type { ApiResponse, PaginatedResponse, SocialComment } from '@/types'

export function SocialComments() {
  const navigate = useNavigate()
  const [comments, setComments] = useState<SocialComment[]>([])
  const [loading, setLoading] = useState(true)
  const [simOpen, setSimOpen] = useState(false)
  const [platform, setPlatform] = useState<'facebook' | 'instagram'>('facebook')
  const [authorName, setAuthorName] = useState('Tanvir Hasan')
  const [body, setBody] = useState('Looks amazing! Black L size ache? CTG delivery charge koto?')

  const reload = useCallback(async () => {
    const res = await get<ApiResponse<PaginatedResponse<SocialComment>>>('/social-comments')
    setComments(res.data.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    get<ApiResponse<PaginatedResponse<SocialComment>>>('/social-comments')
      .then((res) => {
        if (active) setComments(res.data.data.data || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSimulate = async () => {
    if (!body.trim()) return
    await post('/social-comments/simulate', { platform, author_name: authorName, body })
    toast.success('AI replied publicly & sent private DM!')
    setSimOpen(false)
    void reload()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Comment-to-DM"
        description="Full Meta Graph API auto-reply with AI public replies & private DMs on every FB/IG post and Live comment"
        action={{
          label: 'Simulate Comment',
          onClick: () => setSimOpen(true),
          icon: <Play className="mr-2 h-4 w-4" />,
        }}
      />

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : comments.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No comments processed yet. Click Simulate Comment to test the AI auto-reply pipeline.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-2 pt-5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-primary" />
                    <span className="font-semibold">{c.author_name || 'Customer'}</span>
                    <Badge variant="outline" className="capitalize">{c.platform}</Badge>
                    <Badge variant={c.is_sandbox ? 'secondary' : 'default'}>{c.reply_status}</Badge>
                  </div>
                  {c.conversation_id && (
                    <Button size="sm" variant="outline" onClick={() => navigate('/inbox')}>
                      Open Inbox <ExternalLink className="ml-1 h-3 w-3" />
                    </Button>
                  )}
                </div>
                <p className="rounded bg-muted p-2">{c.body}</p>
                <div className="grid gap-2 md:grid-cols-2">
                  <div className="rounded border bg-emerald-50/50 p-2 text-xs">
                    <p className="font-semibold text-emerald-800">AI Public Reply</p>
                    <p className="mt-1">{c.public_reply}</p>
                  </div>
                  <div className="rounded border bg-blue-50/50 p-2 text-xs">
                    <p className="font-semibold text-blue-800">AI Private DM</p>
                    <p className="mt-1 whitespace-pre-wrap">{c.private_dm}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={simOpen} onOpenChange={setSimOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Simulate FB / IG Comment</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Platform</Label>
              <Select value={platform} onValueChange={(v) => setPlatform(v as 'facebook' | 'instagram')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="facebook">Facebook Post / Live</SelectItem>
                  <SelectItem value="instagram">Instagram Post / Live</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Author Name</Label><Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} /></div>
            <div className="space-y-1"><Label>Comment Text</Label><Input value={body} onChange={(e) => setBody(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSimOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleSimulate()}>Run AI Auto-Reply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
