'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Plus, Loader2, RefreshCw, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { INDIVIDUAL: 'bg-sky-900/20 text-sky-400', CORPORATE: 'bg-purple-900/20 text-purple-400', GOVERNMENT: 'bg-amber-900/20 text-amber-400' }
export default function ClientsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  async function load() {
    setLoading(true)
    try { const params = new URLSearchParams(); if (q) params.set('q', q); const j = await authedFetch('/api/wavve-si/law/clients?' + params.toString()).then(r => r.json()); setRows(j.clients || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-slate-400" /> Clients</h2><p className="text-sm text-neutral-500 mt-1">Client directory</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/law-firm/clients/new')} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="mb-4 relative"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" /><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search by name, phone, email, KRA PIN…" className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Open Matters</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-neutral-500">No clients</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/law-firm/clients/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-bold">{r.name}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.kind] || '')}>{r.kind}</span></td><td className="px-4 py-3 text-xs text-neutral-500">{r.phone || r.email || '—'}</td><td className="px-4 py-3 font-mono">{r.openMatters}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}