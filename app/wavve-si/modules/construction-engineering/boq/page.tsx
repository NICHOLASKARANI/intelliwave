'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calculator, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function BoqPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const j = await authedFetch('/api/wavve-si/construction/boq').then(r => r.json()); setRows(j.boqItems || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Calculator className="w-5 h-5 text-yellow-500" /> Bill of Quantities</h2><p className="text-sm text-neutral-500 mt-1">Line items across all projects</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/construction-engineering/boq/new')} className="px-4 py-2 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Qty × Rate</th><th className="px-4 py-3">Total</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-yellow-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No BOQ items</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs text-yellow-400">{r.itemCode || '—'}</td><td className="px-4 py-3 font-bold">{r.description}<div className="text-xs text-neutral-500">{r.projectCode}</div></td><td className="px-4 py-3 text-xs">{r.category}</td><td className="px-4 py-3 font-mono text-xs">{Number(r.quantity).toFixed(2)} {r.unit} × KES {Number(r.rateKes).toFixed(0)}</td><td className="px-4 py-3 font-mono">KES {Number(r.totalKes).toFixed(0)}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}