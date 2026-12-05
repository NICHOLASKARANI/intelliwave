'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { PLANNED: 'bg-sky-900/20 text-sky-400', GROWING: 'bg-green-900/20 text-green-400', HARVESTED: 'bg-emerald-900/20 text-emerald-400', FAILED: 'bg-red-900/20 text-red-400', CANCELLED: 'bg-neutral-800/40 text-neutral-400' }
export default function PlantingsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  async function load() {
    setLoading(true)
    try { const url = '/api/wavve-si/agri/plantings' + (status ? '?status=' + status : ''); const j = await authedFetch(url).then(r => r.json()); setRows(j.plantings || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Calendar className="w-5 h-5 text-lime-500" /> Plantings</h2><p className="text-sm text-neutral-500 mt-1">Planting cycles across farms</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/agriculture-agribusiness/plantings/new')} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'PLANNED', 'GROWING', 'HARVESTED', 'FAILED', 'CANCELLED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-lime-600 text-white border-lime-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Crop</th><th className="px-4 py-3">Farm</th><th className="px-4 py-3">Field</th><th className="px-4 py-3">Planted</th><th className="px-4 py-3">Expected</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No plantings</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/agriculture-agribusiness/plantings/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-bold">{r.cropName} <span className="text-xs text-neutral-500">{r.cropCategory}</span></td><td className="px-4 py-3 text-xs">{r.farmName}</td><td className="px-4 py-3 text-xs">{r.fieldName}</td><td className="px-4 py-3 text-xs">{new Date(r.plantedAt).toLocaleDateString('en-GB')}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.expectedHarvestAt ? new Date(r.expectedHarvestAt).toLocaleDateString('en-GB') : '—'}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}