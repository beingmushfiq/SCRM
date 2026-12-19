import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { SIDEBAR_NAV_ITEMS } from '@/lib/constants'
import { useRole } from '@/hooks/useRole'

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { canAccess } = useRole()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const items = SIDEBAR_NAV_ITEMS.filter(
    (item) =>
      canAccess(item.roles) &&
      item.title.toLowerCase().includes(query.trim().toLowerCase()),
  )

  const go = (path: string) => {
    setOpen(false)
    setQuery('')
    navigate(path)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any module... (Ctrl+K)"
            className="border-0 shadow-none focus-visible:ring-0"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && items.length > 0) {
                go(items[0].path)
              }
            }}
          />
        </div>
        <div className="max-h-[320px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No matching commands.</p>
          ) : (
            items.map((item) => (
              <button
                key={item.path}
                onClick={() => go(item.path)}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
              >
                <span>{item.title}</span>
                <span className="font-mono text-xs text-muted-foreground">{item.path}</span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
