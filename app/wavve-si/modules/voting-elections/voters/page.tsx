'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { REGISTERED: 'bg-neutral-800/40 text-neutral-400', VERIFIED: 'bg-sky-900/20 text-sky-400', VOTED: 'bg-green-900/20 text-green-400', DISQUALIFIED: 'bg-red-900/20 text-red-400' }
export default function VotersPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [elections, setElections] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [electionId, setElectionId] = useState('')
  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (electionId) params.set('electionId', electionId)
      const [v, e] = await Promise.all([authedFetch('/api/wavve-si/voting/voters?' + params).then(r => r.json()), authedFetch('/api/wavve-si/voting/elections').then(r => r.json())])
      setRows(v.voters || []); setElections(e.elections || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [electionId])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-indigo-500" /> Voters</h2><p className="text-sm text-neutral-500 mt-1">Voter roll</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/voting-elections/voters/new')} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Register</button>
      </div>
      <div className="mb-4">
        <select value={electionId} onChange={e => setElectionId(e.target.value)} className="px-3 py-2 rounded-lg text-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
          <option value="">All elections</option>
          {elections.map(e => <option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}
        </select>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Voter #</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">ID / Phone</th><th className="px-4 py-3">Polling Station</th><th className="px-4 py-3">Voted</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No voters</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs text-indigo-400">{r.voterNumber}</td><td className="px-4 py-3 font-bold">{r.firstName} {r.lastName}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.idNumber || r.phone || '—'}</td><td className="px-4 py-3 text-xs">{r.pollingStation || '—'}</td><td className="px-4 py-3">{r.hasVoted ? <span className="text-green-400 text-xs">✓ Yes</span> : <span className="text-neutral-500 text-xs">No</span>}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}