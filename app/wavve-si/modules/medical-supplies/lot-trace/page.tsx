'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ScanBarcode, Plus, Loader2, RefreshCw, Search, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const STATUS_COLORS: Record<string,string> = { IN_STOCK: 'bg-green-900/20 text-green-400', DISPENSED: 'bg-blue-900/20 text-blue-400', RECALLED: 'bg-red-900/20 text-red-400', EXPIRED: 'bg-orange-900/20 text-orange-400' }

export default function LotTracePage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/medical-supplies/lot-trace' + (q ? '?batchNumber=' + encodeURIComponent(q) : '')); const j = await res.json(); setRows(j.traces || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ScanBarcode className="w-5 h-5 text-emerald-500" /> Lot Traceability</h2><p className="text-sm text-neutral-500 mt-1">Batch-to-patient supply chain tracking</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/medical-supplies/lot-trace/new')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Trace</button>
      </div>

      <div className="flex gap-2 mb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search batch number..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Batch</th><th className="px-4 py-3">Product</th><th className="px-4 py-3">Supplier</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Qty</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Expiry</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No traces</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/medical-supplies/lot-trace/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-emerald-400">{r.batchNumber}</td>
                <td className="px-4 py-3 font-bold">{r.productName}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.supplierName || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.patientName || '—'}</td>
                <td className="px-4 py-3 text-neutral-500">{r.quantity || '—'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs font-bold ' + (STATUS_COLORS[r.status] || '')}>{r.status.replace('_',' ')}</span></td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.expiryDate ? new Date(r.expiryDate).toLocaleDateString('en-GB') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}