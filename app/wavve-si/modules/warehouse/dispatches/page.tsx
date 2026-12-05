'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Truck, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const COLORS: Record<string,string> = { PENDING: 'bg-amber-900/20 text-amber-400', DISPATCHED: 'bg-blue-900/20 text-blue-400', IN_TRANSIT: 'bg-indigo-900/20 text-indigo-400', DELIVERED: 'bg-green-900/20 text-green-400', CANCELLED: 'bg-neutral-900/20 text-neutral-400' }

export default function DispatchesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/warehouse/dispatches'); const j = await res.json(); setRows(j.dispatches || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Truck className="w-5 h-5 text-emerald-500" /> Dispatches</h2><p className="text-sm text-neutral-500 mt-1">Outbound shipments</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/warehouse/dispatches/new')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Dispatch</button>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Dispatch #</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Carrier</th><th className="px-4 py-3">Tracking</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No dispatches yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/warehouse/dispatches/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-emerald-400">{r.dispatchNumber}</td>
                <td className="px-4 py-3 font-bold">{r.customerName || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.carrier || '—'}</td>
                <td className="px-4 py-3 font-mono text-xs text-neutral-500">{r.trackingNumber || '—'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs font-bold ' + (COLORS[r.status] || '')}>{r.status.replace('_',' ')}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}