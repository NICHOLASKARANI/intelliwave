'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clock, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function TimeEntriesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [billed, setBilled] = useState('')
  async function load() {
    setLoading(true)
    try { const url = '/api/wavve-si/law/time-entries' + (billed ? '?invoiced=' + billed : ''); const j = await authedFetch(url).then(r => r.json()); setRows(j.timeEntries || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [billed])
  const totalMinutes = rows.reduce((s, r) => s + r.minutes, 0)
  const totalAmount = rows.reduce((s, r) => s + Number(r.amountKes), 0)
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Clock className="w-5 h-5 text-slate-400" /> Time Entries</h2><p className="text-sm text-neutral-500 mt-1">Billable time across matters</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/law-firm/time-entries/new')} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'false', 'true'].map(b => <button key={b} onClick={() => setBilled(b)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (billed === b ? 'bg-slate-600 text-white border-slate-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{b === '' ? 'All' : b === 'false' ? 'Unbilled' : 'Invoiced'}</button>)}
        <div className="ml-auto px-3 py-1.5 rounded-lg text-xs bg-emerald-900/20 text-emerald-400 font-mono">Total: {totalMinutes}min · KES {totalAmount.toFixed(0)}</div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Matter</th><th className="px-4 py-3">Lawyer</th><th className="px-4 py-3">Activity</th><th className="px-4 py-3">Min</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Billed</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No time entries</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-xs">{new Date(r.workedAt).toLocaleDateString('en-GB')}</td><td className="px-4 py-3 text-xs">{r.matterNumber}</td><td className="px-4 py-3 font-bold">{r.lawyer}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.activity}</td><td className="px-4 py-3 font-mono">{r.minutes}</td><td className="px-4 py-3 font-mono">KES {Number(r.amountKes).toFixed(0)}</td><td className="px-4 py-3">{r.invoiced ? <span className="text-emerald-400 text-xs">Yes</span> : <span className="text-amber-400 text-xs">No</span>}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}