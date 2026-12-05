'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { History, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ActivitiesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState('')
  async function load() {
    setLoading(true)
    try { const j = await authedFetch('/api/wavve-si/issues/activities' + (action ? '?action=' + action : '')).then(r => r.json()); setRows(j.activities || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [action])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><History className="w-5 h-5 text-red-500" /> Activity Feed</h2><p className="text-sm text-neutral-500 mt-1">All ticket events</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'CREATED', 'STATUS_CHANGED', 'ASSIGNED', 'COMMENTED', 'RESOLVED', 'CLOSED'].map(a => <button key={a} onClick={() => setAction(a)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (action === a ? 'bg-red-600 text-white border-red-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{a || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        {loading && <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin inline-block text-red-500" /></div>}
        {!loading && rows.length === 0 && <div className="text-center text-neutral-500 py-8">No activity</div>}
        {!loading && rows.map(r => (
          <div key={r.id} onClick={() => router.push('/wavve-si/modules/issue-resolution-hub/tickets/' + r.ticketId)} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
            <div className="flex items-center gap-2"><span className="font-mono text-red-400">{r.ticketNumber}</span><span className="font-bold">{r.action}</span>{r.fromValue && r.toValue && <span className="text-neutral-500">{r.fromValue} → {r.toValue}</span>}{r.note && <span className="text-neutral-500">· {r.note}</span>}<span className="ml-auto text-neutral-500">{new Date(r.createdAt).toLocaleString('en-GB')}</span></div>
          </div>
        ))}
      </div>
    </div>
  )
}