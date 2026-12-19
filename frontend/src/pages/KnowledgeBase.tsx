import { useState, useEffect, useCallback } from 'react'
import { BookOpen, Plus, Search, Trash2, Slash } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { del, get, post } from '@/lib/api'
import type { ApiResponse, CannedResponse, KnowledgeBaseEntry } from '@/types'

export function KnowledgeBase() {
  const [entries, setEntries] = useState<KnowledgeBaseEntry[]>([])
  const [macros, setMacros] = useState<CannedResponse[]>([])
  const [category, setCategory] = useState<KnowledgeBaseEntry['category']>('delivery')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [keywords, setKeywords] = useState('')
  const [testQuery, setTestQuery] = useState('')
  const [testResult, setTestResult] = useState<{ context_text: string; sources: { type: string; title: string }[] } | null>(null)
  const [shortcut, setShortcut] = useState('')
  const [macroTitle, setMacroTitle] = useState('')
  const [macroBody, setMacroBody] = useState('')

  const reload = useCallback(async () => {
    const [kbRes, mRes] = await Promise.all([
      get<ApiResponse<KnowledgeBaseEntry[]>>('/knowledge-base'),
      get<ApiResponse<CannedResponse[]>>('/inbox/canned-responses'),
    ])
    setEntries(kbRes.data.data || [])
    setMacros(mRes.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      get<ApiResponse<KnowledgeBaseEntry[]>>('/knowledge-base'),
      get<ApiResponse<CannedResponse[]>>('/inbox/canned-responses'),
    ]).then(([kbRes, mRes]) => {
      if (active) {
        setEntries(kbRes.data.data || [])
        setMacros(mRes.data.data || [])
      }
    })
    return () => {
      active = false
    }
  }, [])

  const addEntry = async () => {
    if (!title.trim() || !content.trim()) return
    await post('/knowledge-base', { category, title, content, keywords })
    setTitle('')
    setContent('')
    setKeywords('')
    toast.success('Knowledge base entry saved')
    void reload()
  }

  const runRagTest = async () => {
    if (!testQuery.trim()) return
    const res = await post<ApiResponse<{ context_text: string; sources: { type: string; title: string }[] }>>('/knowledge-base/test-query', { query: testQuery })
    setTestResult(res.data.data)
  }

  const addMacro = async () => {
    if (!shortcut.trim() || !macroTitle.trim() || !macroBody.trim()) return
    await post('/inbox/canned-responses', { shortcut, title: macroTitle, body: macroBody })
    setShortcut('')
    setMacroTitle('')
    setMacroBody('')
    toast.success(`Macro /${shortcut} saved`)
    void reload()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Knowledge Base & Macros"
        description="Ground AI Sales replies & Comment-to-DM with live SKUs, FAQs, policies, and quick / slash macros"
      />

      <Tabs defaultValue="kb">
        <TabsList>
          <TabsTrigger value="kb" className="gap-1.5"><BookOpen className="h-4 w-4" /> RAG Knowledge Base</TabsTrigger>
          <TabsTrigger value="macros" className="gap-1.5"><Slash className="h-4 w-4" /> Canned / Macros</TabsTrigger>
        </TabsList>

        <TabsContent value="kb" className="mt-4 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add FAQ / Policy / Delivery Rule</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={(v) => setCategory(v as KnowledgeBaseEntry['category'])}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="delivery">Delivery Charge</SelectItem>
                      <SelectItem value="faq">FAQ</SelectItem>
                      <SelectItem value="policy">Return / Warranty Policy</SelectItem>
                      <SelectItem value="product_note">Product Note / Size Chart</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Inside & Outside Dhaka Charge" /></div>
                <div className="space-y-1"><Label>Keywords</Label><Input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="dhaka, ctg, delivery, charge" /></div>
              </div>
              <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Inside Dhaka 60 BDT (24h), Outside Dhaka 120 BDT (48-72h)..." />
              <Button onClick={() => void addEntry()}><Plus className="mr-1.5 h-4 w-4" /> Save Entry</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Test RAG Retrieval</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input value={testQuery} onChange={(e) => setTestQuery(e.target.value)} placeholder="Ask: CTG delivery charge koto?" />
                <Button variant="outline" onClick={() => void runRagTest()}><Search className="mr-1.5 h-4 w-4" /> Test Match</Button>
              </div>
              {testResult && (
                <div className="space-y-2 rounded-md border bg-muted/40 p-3 text-xs">
                  <div className="flex flex-wrap gap-1">
                    {testResult.sources.map((s, i) => (
                      <Badge key={i} variant="secondary">{s.type}: {s.title}</Badge>
                    ))}
                  </div>
                  <pre className="whitespace-pre-wrap font-mono">{testResult.context_text || 'No matches found.'}</pre>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-3 md:grid-cols-2">
            {entries.map((e) => (
              <Card key={e.id}>
                <CardContent className="flex items-start justify-between gap-3 pt-5 text-sm">
                  <div>
                    <Badge variant="outline" className="mb-1 text-[10px] capitalize">{e.category}</Badge>
                    <p className="font-medium">{e.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{e.content}</p>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => void del(`/knowledge-base/${e.id}`).then(() => reload())}>
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="macros" className="mt-4 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Quick Reply Macro</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={shortcut} onChange={(e) => setShortcut(e.target.value)} placeholder="shortcut (e.g. delivery)" />
                <Input value={macroTitle} onChange={(e) => setMacroTitle(e.target.value)} placeholder="Display title" />
              </div>
              <Textarea value={macroBody} onChange={(e) => setMacroBody(e.target.value)} placeholder="Message inserted when agent types /delivery..." />
              <Button onClick={() => void addMacro()}><Plus className="mr-1.5 h-4 w-4" /> Save Macro</Button>
            </CardContent>
          </Card>

          <div className="grid gap-3 md:grid-cols-2">
            {macros.map((m) => (
              <Card key={m.id}>
                <CardContent className="flex items-start justify-between gap-3 pt-5 text-sm">
                  <div>
                    <Badge variant="secondary" className="mb-1 font-mono text-[10px]">/{m.shortcut}</Badge>
                    <p className="font-medium">{m.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{m.body}</p>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => void del(`/inbox/canned-responses/${m.id}`).then(() => reload())}>
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
