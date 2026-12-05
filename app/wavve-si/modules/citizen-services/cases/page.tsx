'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Inbox, Plus, Loader2, RefreshCw, Search, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const COLORS: Record<string,string> = {
  PENDING: 'bg-amber-900/20 text-amber-400',
  IN_REVIEW: 'bg-blue-900/20 text-blue-400',
  APPROVED: 'bg-green-900/20 text-green-400',
  REJECTED: 'bg-red-900/20 text-red-400',
  RESOLVED: 'bg-emerald-900/20 text-emerald-400',
  CLOSED: 'bg-neutral-900/20 text-neutral-400',
  CANCELLED: 'bg-neutral-900/20 text-neutral-400',
}
const PRIORITY: Record<string,string> = { LOW: 'text-neutral-400', NORMAL: 'text-neutral-300', HIGH: 'text-orange-400', URGENT: 'text-red-400 font-bold' }

export default function CasesPage() {
  const router = useRouter()
  const sp = useSearchParams()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(sp.get('status') || '')

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (q) p.set('q', q)
      if (status) p.set('status', status)
      const res = await authedFetch('/api/wavve-si/citizen-services/cases?' + p.toString())
      const j = await res.json(); setRows(j.cases || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Inbox className="w-5 h-5 text-slate-500" /> Cases</h2><p className="text-sm text-neutral-500 mt-1">Permits, licences, applications</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/citizen-services/cases/new')} className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-800 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Case</button>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search case #, title, applicant..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
        </div>
        <button onClick={load} className="px-3 py-2 rounded-xl bg-slate-700 text-white text-sm font-bold">Search</button>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'PENDING', 'IN_REVIEW', 'APPROVED', 'RESOLVED', 'CLOSED'].map(s => (
          <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-slate-700 text-white border-slate-700' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s.replace('_',' ') || 'All'}</button>
        ))}
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Case #</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Applicant</th><th className="px-4 py-3">Assigned</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No cases yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/citizen-services/cases/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.caseNumber}</td>
                <td className="px-4 py-3 font-bold">{r.title}</td>
                <td className="px-4 py-3 text-neutral-500">{r.applicantName}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.assignedToName || '—'}</td>
                <td className="px-4 py-3 text-xs"><span className={PRIORITY[r.priority] || ''}>{r.priority}</span></td>
                <td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs font-bold ' + (COLORS[r.status] || '')}>{r.status.replace('_',' ')}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}