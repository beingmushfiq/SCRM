import { useState, useEffect, useCallback } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import api, { get } from '@/lib/api'
import type { ApiResponse } from '@/types'

interface TableData {
  title: string
  headings: string[]
  rows: (string | number | null)[][]
}

export function ReportDetail({ type }: { type: 'sales' | 'employees' | 'orders' | 'telesales' }) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [table, setTable] = useState<TableData | null>(null)
  const [loading, setLoading] = useState(true)

  const loadReport = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = { type, format: 'json' }
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      const res = await get<ApiResponse<TableData>>('/reports/export', { params })
      setTable(res.data.data)
    } catch {
      toast.error('Failed to load report')
    } finally {
      setLoading(false)
    }
  }, [type, dateFrom, dateTo])

  useEffect(() => {
    let active = true
    const params: Record<string, string> = { type, format: 'json' }
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    get<ApiResponse<TableData>>('/reports/export', { params })
      .then((res) => {
        if (active) setTable(res.data.data)
      })
      .catch(() => {
        if (active) toast.error('Failed to load report')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [type, dateFrom, dateTo])

  const handleDownload = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      const params: Record<string, string> = { type, format }
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      const res = await api.get('/reports/export', { params, responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${type}-report.${format}`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success(`Downloaded ${type}-report.${format}`)
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}`)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={table?.title || `${type.charAt(0).toUpperCase() + type.slice(1)} Report`}
        description="Filter by date range and export as CSV, Excel, or PDF"
        breadcrumbs={[{ label: 'Reports', href: '/reports' }, { label: type }]}
      />

      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => void handleDownload('csv')}>
          <Download className="mr-1 h-4 w-4" /> CSV
        </Button>
        <Button variant="outline" size="sm" onClick={() => void handleDownload('xlsx')}>
          <Download className="mr-1 h-4 w-4" /> Excel
        </Button>
        <Button size="sm" onClick={() => void handleDownload('pdf')}>
          <Download className="mr-1 h-4 w-4" /> PDF
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 pt-6">
          <div className="space-y-1">
            <Label>From</Label>
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>To</Label>
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <Button variant="outline" onClick={() => void loadReport()}>Apply</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Results</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><LoadingSpinner /></div>
          ) : !table || table.rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No records for selected filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left">
                    {table.headings.map((h) => (
                      <th key={h} className="p-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {table.rows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="p-3">{cell ?? '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
