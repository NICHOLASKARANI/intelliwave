'use client'
import { useEffect, useState } from 'react'
import { History, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const AC: Record<string, string> = { ELECTION_CREATED: 'bg-sky-900/20 text-sky-400', ELECTION_OPENED: 'bg-green-900/20 text-green-400', ELECTION_CLOSED: 'bg-amber-900/20 text-amber-400', VOTER_REGISTERED: 'bg-neutral-800/40 text-neutral-400', VOTER_VERIFIED: 'bg-indigo-900/20 text-indigo-400', BALLOT_ISSUED: 'bg-purple-900/20 text-purple-400', BALLOT_CAST: 'bg-emerald-900/20 text-emerald-400', TALLIED: 'bg-amber-900/20 text-amber-400', RESULT_PUBLISHED: 'bg-green-900/20 text-green-400' }
export default function AuditLogsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [elections, setElections] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [electionId, setElectionId] = useState('')
  const [action, setAction] = useState('')
  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (electionId) params.set('electionId', electionId)
      if (action) params.set('action', action)
      const [a, e] = await Promise.all([authedFetch('/api/wavve-si/voting/audit-logs?' + params).then(r => r.json()), authedFetch('/api/wavve-si/voting/elections').then(r => r.json())])
      setRows(a.auditLogs || []); setElections(e.elections || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [electionId, action])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><History className="w-5 h-5 text-indigo-500" /> Audit Log</h2><p className="text-sm text-neutral-500 mt-1">Complete audit trail</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        <select value={electionId} onChange={e => setElectionId(e.target.value)} className="px-3 py-2 rounded-lg text-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
          <option value="">All elections</option>
          {elections.map(e => <option key={e.id} value={e.id}>{e.code}</option>)}
        </select>
        <select value={action} onChange={e => setAction(e.target.value)} className="px-3 py-2 rounded-lg text-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
          <option value="">All actions</option>
          {Object.keys(AC).map(a => <option key={a}>{a}</option>)}
        </select>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        {loading && <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></div>}
        {!loading && rows.length === 0 && <div className="text-center text-neutral-500 py-8">No audit entries</div>}
        {!loading && rows.map(r => (
          <div key={r.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs flex items-center gap-2">
            <span className="text-neutral-500 w-32">{new Date(r.createdAt).toLocaleString('en-GB')}</span>
            <span className={'px-2 py-0.5 rounded font-bold ' + (AC[r.action] || '')}>{r.action}</span>
            {r.electionCode && <span className="font-mono text-indigo-400">{r.electionCode}</span>}
            <span className="ml-auto text-neutral-500">{r.entityType || ''} {r.entityId ? r.entityId.slice(0, 8) : ''} · {r.actor || 'system'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}