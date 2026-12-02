'use client'
import { useEffect, useState } from 'react'
import { BarChart3, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function AnalysisPage() {
  const [rows, setRows] = useState<any[]>([]); const [layers, setLayers] = useState<any[]>([])
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  const [layerId, setLayerId] = useState(''); const [name, setName] = useState(''); const [analysisType, setAnalysisType] = useState('COUNT')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/gis/analysis'); const j = await r.json(); setRows(j.analyses || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load(); authedFetch('/api/wavve-si/gis/layers?status=ACTIVE').then(r => r.json()).then(j => setLayers(j.layers || [])).catch(() => {}) }, [])
  async function run() {
    if (!layerId || !name) return; setBusy(true); setError('')
    try {
      const r = await authedFetch('/api/wavve-si/gis/analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ layerId, name, analysisType }) })
      if (!r.ok) throw new Error('Failed'); setName(''); await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><BarChart3 className="w-5 h-5 text-teal-500" /> Spatial Analysis</h2><p className="text-sm text-neutral-500 mt-1">Run analyses on layers</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-3">Run New Analysis</h3>
        <div className="flex gap-2 flex-wrap">
          <select value={layerId} onChange={e => setLayerId(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Layer —</option>{layers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Analysis name" className="flex-1 min-w-[120px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <select value={analysisType} onChange={e => setAnalysisType(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option>COUNT</option><option>AREA_SUM</option><option>BBOX</option></select>
          <button onClick={run} disabled={busy || !layerId || !name} className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Run</button>
        </div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Result</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">When</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-teal-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No analyses yet</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{r.name}</td><td className="px-4 py-3 text-xs">{r.analysisType}</td><td className="px-4 py-3 font-mono text-xs">{JSON.stringify(r.result).slice(0, 60)}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-emerald-900/20 text-emerald-400">{r.status}</span></td><td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.startedAt).toLocaleString('en-GB')}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}