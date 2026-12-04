'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { SCHEDULED: 'bg-sky-900/20 text-sky-400', COMPLETED: 'bg-green-900/20 text-green-400', ADJOURNED: 'bg-amber-900/20 text-amber-400', CANCELLED: 'bg-red-900/20 text-red-400' }
export default function CourtDatesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [show, setShow] = useState('upcoming')
  async function load() {
    setLoading(true)
    try {
      const url = show === 'upcoming' ? '/api/wavve-si/law/court-dates?upcoming=true' : '/api/wavve-si/law/court-dates'
      const j = await authedFetch(url).then(r => r.json()); setRows(j.courtDates || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [show])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Calendar className="w-5 h-5 text-slate-400" /> Court Dates</h2><p className="text-sm text-neutral-500 mt-1">Hearings and deadlines</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/law-firm/court-dates/new')} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4">
        {[['upcoming','Upcoming'],['all','All']].map(([k, l]) => <button key={k} onClick={() => setShow(k)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (show === k ? 'bg-slate-600 text-white border-slate-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{l}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">When</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Matter</th><th className="px-4 py-3">Court</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No court dates</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-xs">{new Date(r.scheduledAt).toLocaleString('en-GB')}</td><td className="px-4 py-3 font-bold">{r.title}</td><td className="px-4 py-3 text-xs">{r.matterNumber}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.court || '—'}</td><td className="px-4 py-3 text-xs">{r.kind}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}