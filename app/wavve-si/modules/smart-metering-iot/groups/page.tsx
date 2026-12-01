'use client'
import { useEffect, useState } from 'react'
import { Boxes, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function GroupsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/smart-metering/groups'); const j = await r.json(); setRows(j.groups || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Boxes className="w-5 h-5 text-indigo-500" /> Device Groups</h2><p className="text-sm text-neutral-500 mt-1">Organise devices by site/region</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></div>}
        {!loading && rows.length === 0 && <div className="col-span-full py-8 text-center text-neutral-500">No groups yet</div>}
        {!loading && rows.map(g => (
          <div key={g.id} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="font-bold mb-1">{g.name}</div>
            <div className="text-xs text-neutral-500 mb-2">{g.description || '—'}</div>
            <div className="text-xs text-neutral-400">{g.location || '—'} · {g.deviceCount} devices</div>
          </div>
        ))}
      </div>
    </div>
  )
}