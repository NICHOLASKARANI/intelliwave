'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function DocumentsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const j = await authedFetch('/api/wavve-si/law/documents').then(r => r.json()); setRows(j.documents || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><FileText className="w-5 h-5 text-slate-400" /> Documents</h2><p className="text-sm text-neutral-500 mt-1">Pleadings, contracts, evidence</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/law-firm/documents/new')} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Title</th><th className="px-4 py-3">Matter</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Filed</th><th className="px-4 py-3">Link</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No documents</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{r.title}</td><td className="px-4 py-3 text-xs">{r.matterNumber}</td><td className="px-4 py-3 text-xs">{r.kind}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.filedAt ? new Date(r.filedAt).toLocaleDateString('en-GB') : '—'}</td><td className="px-4 py-3 text-xs">{r.externalUrl ? <a href={r.externalUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:underline">Open</a> : '—'}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}