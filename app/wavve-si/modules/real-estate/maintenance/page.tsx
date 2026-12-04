'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Wrench, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const COLORS: Record<string,string> = { OPEN: 'bg-amber-900/20 text-amber-400', ASSIGNED: 'bg-blue-900/20 text-blue-400', IN_PROGRESS: 'bg-indigo-900/20 text-indigo-400', COMPLETED: 'bg-green-900/20 text-green-400', CANCELLED: 'bg-neutral-900/20 text-neutral-400' }
const PRIORITY: Record<string,string> = { LOW: 'text-neutral-400', NORMAL: 'text-neutral-300', HIGH: 'text-orange-400', URGENT: 'text-red-400' }

export default function MaintenancePage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/real-estate/maintenance'); const j = await res.json(); setRows(j.requests || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Wrench className="w-5 h-5 text-red-500" /> Maintenance</h2><p className="text-sm text-neutral-500 mt-1">Property maintenance requests</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/real-estate/maintenance/new')} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Report Issue</button>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">#</th><th className="px-4 py-3">Property</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-red-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No maintenance requests</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/real-estate/maintenance/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-red-400">{r.requestNumber}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.propertyTitle}</td>
                <td className="px-4 py-3 font-bold">{r.title}</td>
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