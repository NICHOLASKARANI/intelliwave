'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function LayerDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ layer: null, features: [], datasets: [], analyses: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/gis/layers/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-lime-500" /></div>
  if (!data.layer) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/gis-geospatial/layers" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.layer.name}</h2><p className="text-sm text-neutral-500 font-mono">{data.layer.code} · {data.layer.layerType} · {data.layer.geometryType}</p></div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Features</div><div className="text-lg font-mono font-bold">{data.features.length}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Datasets</div><div className="text-lg font-mono font-bold">{data.datasets.length}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Analyses</div><div className="text-lg font-mono font-bold">{data.analyses.length}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Status</div><div className="text-lg font-bold text-emerald-400">{data.layer.status}</div></div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-2">Recent Features ({data.features.length})</h3>
        {data.features.length === 0 ? <div className="text-sm text-neutral-500 py-2">No features yet</div> : data.features.slice(0, 20).map((f: any) => (
          <div key={f.id} className="py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
            <span className="font-bold">{f.name || '(unnamed)'}</span>
            <span className="text-neutral-500">{(f.geometry && f.geometry.type) || '—'}</span>
            <span className="ml-auto text-neutral-400">{f.county || '—'}/{f.ward || '—'}</span>
          </div>
        ))}
      </div>
      <h3 className="text-sm font-bold mb-2">Recent Analyses ({data.analyses.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs text-neutral-500"><th className="px-4 py-2">Name</th><th className="px-4 py-2">Type</th><th className="px-4 py-2">Result</th><th className="px-4 py-2">When</th></tr></thead>
          <tbody>
            {data.analyses.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-neutral-500 text-xs">No analyses yet</td></tr>}
            {data.analyses.map((a: any) => (<tr key={a.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-2 text-xs">{a.name}</td><td className="px-4 py-2 text-xs">{a.analysisType}</td><td className="px-4 py-2 font-mono text-xs">{JSON.stringify(a.result).slice(0, 40)}</td><td className="px-4 py-2 text-xs text-neutral-500">{new Date(a.startedAt).toLocaleString('en-GB')}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}