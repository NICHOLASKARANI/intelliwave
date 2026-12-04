'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trees, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function StandsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [standType, setStandType] = useState('')
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/forestry/stands' + (standType ? '?standType=' + standType : '')); const j = await r.json(); setRows(j.stands || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [standType])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Trees className="w-5 h-5 text-emerald-500" /> Forest Stands</h2><p className="text-sm text-neutral-500 mt-1">Managed forest stands</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/forestry/stands/new')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {['', 'INDIGENOUS', 'PLANTATION', 'BAMBOO', 'MANGROVE', 'MIXED'].map(s => <button key={s} onClick={() => setStandType(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (standType === s ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Species</th><th className="px-4 py-3">Area (ha)</th><th className="px-4 py-3">Trees</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No stands yet</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs text-emerald-400">{r.code}</td><td className="px-4 py-3 font-bold">{r.name}</td><td className="px-4 py-3 text-xs">{r.standType}</td><td className="px-4 py-3 text-xs">{r.species || '—'}</td><td className="px-4 py-3 font-mono">{r.areaHa || '—'}</td><td className="px-4 py-3 font-mono">{r.treeCount}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}