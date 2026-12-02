'use client'
import { useEffect, useState } from 'react'
import { GitBranch, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function RevisionsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/plm/revisions'); const j = await r.json(); setRows(j.revisions || []) }
    catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><GitBranch className="w-5 h-5 text-violet-500" /> Revisions</h2>
          <p className="text-sm text-neutral-500 mt-1">Item revisions and approval status</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Item</th><th className="px-4 py-3">Revision</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Status</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-violet-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-neutral-500">No revisions yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.itemName}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.revisionCode}</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.revisionDate).toLocaleDateString('en-GB')}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-violet-900/20 text-violet-400">{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}