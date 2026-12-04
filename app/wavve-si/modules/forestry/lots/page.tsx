'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Package, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function LotsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [status, setStatus] = useState('')
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/forestry/lots' + (status ? '?status=' + status : '')); const j = await r.json(); setRows(j.lots || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Package className="w-5 h-5 text-teal-500" /> Timber Lots</h2><p className="text-sm text-neutral-500 mt-1">Harvested timber lots</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/forestry/lots/new')} className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'AVAILABLE', 'SOLD', 'DISPATCHED', 'DAMAGED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-teal-600 text-white border-teal-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Lot #</th><th className="px-4 py-3">Stand</th><th className="px-4 py-3">Species</th><th className="px-4 py-3">Volume m³</th><th className="px-4 py-3">Grade</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-teal-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No lots</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs">{r.lotNo}</td><td className="px-4 py-3 text-xs">{r.standName || '—'}</td><td className="px-4 py-3">{r.species || '—'}</td><td className="px-4 py-3 font-mono">{Number(r.volumeM3).toLocaleString()}</td><td className="px-4 py-3 text-xs">{r.gradeQuality}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}