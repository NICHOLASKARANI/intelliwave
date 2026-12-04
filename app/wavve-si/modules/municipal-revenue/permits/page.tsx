'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BadgeCheck, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function PermitsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/municipal-revenue/permits'); const j = await r.json(); setRows(j.permits || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><BadgeCheck className="w-5 h-5 text-emerald-500" /> Permits</h2><p className="text-sm text-neutral-500 mt-1">Business & operational permits</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/municipal-revenue/permits/new')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Permit #</th><th className="px-4 py-3">Holder</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Fee</th><th className="px-4 py-3">Valid To</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No permits yet</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs">{r.permitNo}</td><td className="px-4 py-3 font-bold">{r.holderName}</td><td className="px-4 py-3 text-xs">{r.permitType}</td><td className="px-4 py-3 font-mono">{Number(r.feeKes).toLocaleString()}</td><td className="px-4 py-3 text-xs">{new Date(r.validTo).toLocaleDateString('en-GB')}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}