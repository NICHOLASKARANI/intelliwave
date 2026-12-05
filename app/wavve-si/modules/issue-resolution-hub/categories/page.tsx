'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FolderTree, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const KC: Record<string, string> = { COMPLAINT: 'bg-red-900/20 text-red-400', INCIDENT: 'bg-amber-900/20 text-amber-400', REQUEST: 'bg-sky-900/20 text-sky-400', QUESTION: 'bg-purple-900/20 text-purple-400' }
export default function CategoriesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const j = await authedFetch('/api/wavve-si/issues/categories').then(r => r.json()); setRows(j.categories || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><FolderTree className="w-5 h-5 text-red-500" /> Categories</h2><p className="text-sm text-neutral-500 mt-1">Issue categories with SLA presets</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/issue-resolution-hub/categories/new')} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">SLA</th><th className="px-4 py-3">Default Priority</th><th className="px-4 py-3">Open Tickets</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-red-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No categories</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{r.name}<div className="text-xs font-mono text-neutral-500">{r.code}</div></td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (KC[r.kind] || '')}>{r.kind}</span></td><td className="px-4 py-3 font-mono">{r.defaultSlaHours}h</td><td className="px-4 py-3 text-xs">{r.defaultPriority}</td><td className="px-4 py-3 font-mono">{r.openTickets}</td><td className="px-4 py-3">{r.isActive ? <span className="text-xs text-green-400">Active</span> : <span className="text-xs text-neutral-500">Inactive</span>}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}