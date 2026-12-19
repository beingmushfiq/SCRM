import { useState, useEffect, useCallback } from 'react'
import { Plus, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { get, post } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { ApiResponse, PaginatedResponse, Product, ProductVariant } from '@/types'

export function ProductsList() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [adjustVariant, setAdjustVariant] = useState<ProductVariant | null>(null)
  const [adjustQty, setAdjustQty] = useState('10')
  const [adjustNote, setAdjustNote] = useState('')
  const [form, setForm] = useState({ name: '', category: '', sku: '', price: '', cogs: '', stock_qty: '10' })

  const reload = useCallback(async () => {
    const res = await get<ApiResponse<PaginatedResponse<Product>>>('/products')
    setProducts(res.data.data.data || [])
  }, [])

  useEffect(() => {
    let active = true
    get<ApiResponse<PaginatedResponse<Product>>>('/products')
      .then((res) => {
        if (active) setProducts(res.data.data.data || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast.error('Product name is required')
      return
    }
    try {
      await post('/products', {
        name: form.name,
        category: form.category || null,
        sku: form.sku || undefined,
        price: Number(form.price) || 0,
        cogs: Number(form.cogs) || 0,
        stock_qty: Number(form.stock_qty) || 0,
      })
      toast.success('Product created')
      setCreateOpen(false)
      setForm({ name: '', category: '', sku: '', price: '', cogs: '', stock_qty: '10' })
      void reload()
    } catch {
      toast.error('Failed to create product')
    }
  }

  const handleAdjust = async () => {
    if (!adjustVariant) return
    try {
      await post(`/variants/${adjustVariant.id}/adjust-stock`, {
        type: 'in',
        quantity: Number(adjustQty) || 0,
        note: adjustNote || 'Manual stock addition',
      })
      toast.success('Stock updated')
      setAdjustVariant(null)
      setAdjustNote('')
      void reload()
    } catch {
      toast.error('Failed to adjust stock')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & SKUs"
        description="Product catalog, variant stock reservation, COGS tracking, and low-stock alerts"
        action={{
          label: 'Add Product',
          onClick: () => setCreateOpen(true),
          icon: <Plus className="mr-2 h-4 w-4" />,
        }}
      />

      <Card>
        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No products yet. Add your first SKU.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="p-3">Product</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Price / COGS</th>
                  <th className="p-3">On Hand</th>
                  <th className="p-3">Reserved</th>
                  <th className="p-3">Available</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.flatMap((p) =>
                  p.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="p-3">
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.category || 'General'} · {v.name}</p>
                      </td>
                      <td className="p-3 font-mono text-xs">{v.sku}</td>
                      <td className="p-3">
                        {formatCurrency(Number(v.price))}
                        <span className="block text-xs text-muted-foreground">COGS: {formatCurrency(Number(v.cogs))}</span>
                      </td>
                      <td className="p-3">{v.stock_qty}</td>
                      <td className="p-3 text-amber-600">{v.reserved_qty}</td>
                      <td className="p-3">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          {v.available_qty}
                          {v.is_low_stock && (
                            <Badge variant="destructive" className="gap-1 text-[10px]">
                              <AlertTriangle className="h-3 w-3" /> Low
                            </Badge>
                          )}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => setAdjustVariant(v)}>
                          + Restock
                        </Button>
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Product &amp; Default SKU</DialogTitle></DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div className="space-y-1"><Label>SKU (optional)</Label><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
            <div className="space-y-1"><Label>Price (BDT)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div className="space-y-1"><Label>COGS (BDT)</Label><Input type="number" value={form.cogs} onChange={(e) => setForm({ ...form, cogs: e.target.value })} /></div>
            <div className="space-y-1 sm:col-span-2"><Label>Initial Stock</Label><Input type="number" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleCreate()}>Save Product</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!adjustVariant} onOpenChange={(o) => !o && setAdjustVariant(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Restock {adjustVariant?.sku}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Quantity to Add</Label><Input type="number" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} /></div>
            <div className="space-y-1"><Label>Note</Label><Input value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} placeholder="Supplier batch #..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustVariant(null)}>Cancel</Button>
            <Button onClick={() => void handleAdjust()}>Apply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
