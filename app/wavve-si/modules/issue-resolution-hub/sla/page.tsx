'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldAlert, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function SlaPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState('breached')
  async function load() {
    setLoading(true)
    try { const j = await authedFetch('/api/wavve-si/issues/sla?mode=' + mode).then(r => r.json()); setRows(j.sla || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [mode])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-red-500" /> SLA Monitor</h2><p className="text-sm text-neutral-500 mt-1">Breached and at-risk tickets</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex gap-2 mb-4">
        {[['breached','Breached'],['at_risk','At Risk (<12h)'],['active','All Active']].map(([k,l]) => <button key={k} onClick={() => setMode(k)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (mode === k ? 'bg-red-600 text-white border-red-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{l}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Ticket</th><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Assignee</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-red-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No {mode} tickets</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/issue-resolution-hub/tickets/' + r.ticketId)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-mono text-xs text-red-400">{r.ticketNumber}</td><td className="px-4 py-3 font-bold">{r.subject}</td><td className="px-4 py-3 text-xs">{r.priority}</td><td className="px-4 py-3 text-xs">{r.assigneeName || '—'}</td><td className="px-4 py-3 text-xs text-red-400 font-bold">{new Date(r.dueAt).toLocaleString('en-GB')}</td><td className="px-4 py-3 text-xs">{r.ticketStatus}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}