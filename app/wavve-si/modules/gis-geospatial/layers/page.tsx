'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Layers, Plus, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function LayersPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [layerType, setLayerType] = useState('')
  async function load() { setLoading(true); setError(''); try { const r = await authedFetch('/api/wavve-si/gis/layers' + (layerType ? '?layerType=' + layerType : '')); if (!r.ok) throw new Error('Failed'); const j = await r.json(); setRows(j.layers || []) } catch (e: any) { setError(e.message) } finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [layerType])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-lime-500" /> Layers</h2><p className="text-sm text-neutral-500 mt-1">Geometry layers</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/gis-geospatial/layers/new')} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Layer</button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {['', 'ADMIN', 'LAND', 'DELIVERY', 'UTILITY', 'ASSET', 'GENERAL'].map(s => <button key={s} onClick={() => setLayerType(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (layerType === s ? 'bg-lime-600 text-white border-lime-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All types'}</button>)}
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Geometry</th><th className="px-4 py-3">Features</th><th className="px-4 py-3">Analyses</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No layers yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/gis-geospatial/layers/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-lime-400">{r.code}</td>
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-neutral-500">{r.layerType}</td>
                <td className="px-4 py-3 text-xs">{r.geometryType}</td>
                <td className="px-4 py-3 font-mono">{r.featureCount}</td>
                <td className="px-4 py-3 font-mono">{r.analysisCount}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (r.status === 'ACTIVE' ? 'bg-emerald-900/20 text-emerald-400' : 'bg-neutral-800/40 text-neutral-400')}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}