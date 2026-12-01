'use client'
import { useEffect, useState } from 'react'
import { Layers, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CollectionsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/digital-assets/collections'); const j = await r.json(); setRows(j.collections || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-indigo-500" /> Collections</h2><p className="text-sm text-neutral-500 mt-1">Group related assets</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></div>}
        {!loading && rows.length === 0 && <div className="col-span-full py-8 text-center text-neutral-500">No collections yet</div>}
        {!loading && rows.map(c => (<div key={c.id} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="font-bold">{c.name}</div><div className="text-xs text-neutral-500 mt-1">{c.description || '—'}</div><div className="text-xs text-neutral-400 mt-2">{c.kind} · {c.assetCount} assets</div></div>))}
      </div>
    </div>
  )
}