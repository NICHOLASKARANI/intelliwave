'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ListChecks, Plus, Loader2, RefreshCw, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { OPEN: 'bg-red-900/20 text-red-400', IN_PROGRESS: 'bg-sky-900/20 text-sky-400', WAITING_CUSTOMER: 'bg-amber-900/20 text-amber-400', RESOLVED: 'bg-green-900/20 text-green-400', CLOSED: 'bg-neutral-800/40 text-neutral-400', CANCELLED: 'bg-neutral-800/40 text-neutral-500' }
const PC: Record<string, string> = { LOW: 'text-neutral-400', NORMAL: 'text-sky-400', HIGH: 'text-amber-400', URGENT: 'text-red-400' }
export default function TicketsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [q, setQ] = useState('')
  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      if (priority) params.set('priority', priority)
      if (q) params.set('q', q)
      const j = await authedFetch('/api/wavve-si/issues/tickets?' + params.toString()).then(r => r.json())
      setRows(j.tickets || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status, priority])
  const now = Date.now()
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ListChecks className="w-5 h-5 text-red-500" /> Tickets</h2><p className="text-sm text-neutral-500 mt-1">All complaints, incidents, requests</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/issue-resolution-hub/tickets/new')} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        <div className="flex-1 relative min-w-[200px]"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" /><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search…" className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        {['', 'OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-red-600 text-white border-red-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">#</th><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Module</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">SLA</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-red-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No tickets</td></tr>}
            {!loading && rows.map(r => {
              const overdue = r.dueAt && !['RESOLVED','CLOSED','CANCELLED'].includes(r.status) && new Date(r.dueAt).getTime() < now
              return (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/issue-resolution-hub/tickets/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-mono text-xs text-red-400">{r.ticketNumber}</td><td className="px-4 py-3 font-bold">{r.subject}</td><td className="px-4 py-3 text-xs">{r.categoryName || '—'}</td><td className="px-4 py-3 text-xs">{r.moduleSource || '—'}</td><td className="px-4 py-3"><span className={'text-xs font-bold ' + (PC[r.priority] || '')}>{r.priority}</span></td><td className="px-4 py-3 text-xs">{r.dueAt ? <span className={overdue ? 'text-red-400 font-bold' : 'text-neutral-500'}>{new Date(r.dueAt).toLocaleDateString('en-GB')}{overdue ? ' (breached)' : ''}</span> : '—'}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>)
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}