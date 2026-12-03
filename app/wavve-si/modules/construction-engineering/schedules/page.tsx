'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarRange, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { PLANNED: 'bg-neutral-800/40 text-neutral-400', ACTIVE: 'bg-green-900/20 text-green-400', COMPLETED: 'bg-sky-900/20 text-sky-400', DELAYED: 'bg-red-900/20 text-red-400' }
export default function SchedulesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const j = await authedFetch('/api/wavve-si/construction/schedules').then(r => r.json()); setRows(j.schedules || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><CalendarRange className="w-5 h-5 text-yellow-500" /> Schedules</h2><p className="text-sm text-neutral-500 mt-1">Phases and milestones</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/construction-engineering/schedules/new')} className="px-4 py-2 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Dates</th><th className="px-4 py-3">Tasks</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-yellow-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No schedules</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/construction-engineering/schedules/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-bold">{r.name}</td><td className="px-4 py-3 text-xs">{r.projectCode}</td><td className="px-4 py-3 text-xs">{r.kind}</td><td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.startDate).toLocaleDateString('en-GB')}{r.endDate ? ' → ' + new Date(r.endDate).toLocaleDateString('en-GB') : ''}</td><td className="px-4 py-3 font-mono">{r.taskCount}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}