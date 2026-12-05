'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const FLOW: Record<string, {next: string; label: string; color: string}[]> = {
  PENDING: [{next: 'RECEIVING', label: 'Start Receiving', color: 'bg-blue-600'}, {next: 'CANCELLED', label: 'Cancel', color: 'bg-red-600'}],
  RECEIVING: [{next: 'COMPLETED', label: 'Complete', color: 'bg-green-600'}],
}

export default function ReceiptDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/warehouse/receipts/' + params.id); if (!res.ok) throw new Error('Not found'); setData(await res.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus(s: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/warehouse/receipts/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: s }) }); await load() } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-blue-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/warehouse/receipts" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const r = data.receipt
  const flow = FLOW[r.status] || []
  return (
    <div>
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/warehouse/receipts" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{r.receiptNumber}</h2><p className="text-sm text-neutral-500 mt-1">{r.supplierName || 'No supplier'} · {r.status}</p></div></div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4">
        <h3 className="font-bold text-sm mb-3">Lines ({data.lines.length})</h3>
        <table className="w-full text-sm">
          <thead className="text-xs uppercase text-neutral-500 border-b"><tr><th className="text-left py-2">Product</th><th className="text-left py-2">SKU</th><th className="text-right py-2">Expected</th><th className="text-right py-2">Received</th></tr></thead>
          <tbody>{data.lines.map((l: any) => <tr key={l.id} className="border-b border-neutral-100 dark:border-neutral-800/50"><td className="py-2">{l.productName}</td><td className="py-2 text-xs text-neutral-500">{l.sku || '—'}</td><td className="py-2 text-right font-mono">{l.quantityExpected}</td><td className="py-2 text-right font-mono text-green-400">{l.quantityReceived}</td></tr>)}</tbody>
        </table>
      </div>

      {flow.length > 0 && <div className="flex gap-3">{flow.map(f => <button key={f.next} onClick={() => changeStatus(f.next)} disabled={saving} className={'px-5 py-2.5 rounded-xl text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 ' + f.color}>{saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : f.label}</button>)}</div>}
    </div>
  )
}