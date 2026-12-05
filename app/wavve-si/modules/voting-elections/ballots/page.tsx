'use client'
import { useEffect, useState } from 'react'
import { FileCheck, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function BallotsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [elections, setElections] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [electionId, setElectionId] = useState('')
  const [usedFilter, setUsedFilter] = useState('')
  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (electionId) params.set('electionId', electionId)
      if (usedFilter) params.set('used', usedFilter)
      const [b, e] = await Promise.all([authedFetch('/api/wavve-si/voting/ballots?' + params).then(r => r.json()), authedFetch('/api/wavve-si/voting/elections').then(r => r.json())])
      setRows(b.ballots || []); setElections(e.elections || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [electionId, usedFilter])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><FileCheck className="w-5 h-5 text-indigo-500" /> Ballots</h2><p className="text-sm text-neutral-500 mt-1">Ballot paper issuance & usage</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        <select value={electionId} onChange={e => setElectionId(e.target.value)} className="px-3 py-2 rounded-lg text-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
          <option value="">All elections</option>
          {elections.map(e => <option key={e.id} value={e.id}>{e.code}</option>)}
        </select>
        {[['', 'All'],['false', 'Unused'],['true', 'Used']].map(([k,l]) => <button key={k} onClick={() => setUsedFilter(k)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (usedFilter === k ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{l}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Ballot Hash</th><th className="px-4 py-3">Position</th><th className="px-4 py-3">Issued At</th><th className="px-4 py-3">Used</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-neutral-500">No ballots</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs text-indigo-400">{r.ballotHash.slice(0, 16)}…</td><td className="px-4 py-3 text-xs">{r.positionName}</td><td className="px-4 py-3 text-xs">{new Date(r.issuedAt).toLocaleString('en-GB')}</td><td className="px-4 py-3">{r.used ? <span className="text-green-400 text-xs">✓ Used</span> : <span className="text-neutral-500 text-xs">Unused</span>}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}