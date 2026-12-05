'use client'
import { useEffect, useState } from 'react'
import { BarChart3, Loader2, RefreshCw, Trophy } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ResultsPage() {
  const [elections, setElections] = useState<any[]>([])
  const [electionId, setElectionId] = useState('')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    authedFetch('/api/wavve-si/voting/elections').then(r => r.json()).then(j => setElections(j.elections || [])).catch(() => {})
    const params = new URLSearchParams(window.location.search)
    const eid = params.get('electionId')
    if (eid) setElectionId(eid)
  }, [])
  async function load() {
    if (!electionId) return
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/voting/results?electionId=' + electionId).then(r => r.json()); setData(r) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [electionId])
  const grouped: Record<string, any[]> = {}
  if (data?.results) {
    for (const r of data.results) {
      if (!grouped[r.positionName]) grouped[r.positionName] = []
      grouped[r.positionName].push(r)
    }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><BarChart3 className="w-5 h-5 text-indigo-500" /> Results</h2><p className="text-sm text-neutral-500 mt-1">Election results by position</p></div>
        <button onClick={load} disabled={loading || !electionId} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="mb-4">
        <select value={electionId} onChange={e => setElectionId(e.target.value)} className="px-3 py-2 rounded-lg text-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
          <option value="">— Select election —</option>
          {elections.map(e => <option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}
        </select>
      </div>
      {!electionId && <div className="text-neutral-500 text-center py-8">Select an election to view results</div>}
      {data?.election && <div className="mb-4 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="font-bold">{data.election.name}</div><div className="text-xs text-neutral-500">{data.election.status} · {data.results.length} result rows</div></div>}
      {Object.entries(grouped).map(([posName, results]) => {
        const total = results.reduce((s: number, r: any) => s + r.voteCount, 0)
        return (
          <div key={posName} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
            <h3 className="text-sm font-bold mb-3">{posName}</h3>
            {results.map((r: any) => {
              const pct = total > 0 ? Math.round((r.voteCount / total) * 100) : 0
              return (
                <div key={r.id} className="mb-2">
                  <div className="flex items-center gap-2 text-xs mb-1">
                    {r.isWinner && <Trophy className="w-3 h-3 text-amber-400" />}
                    <span className={r.isWinner ? 'font-bold' : ''}>{r.candidateName}</span>
                    <span className="text-neutral-500">{r.partyName}</span>
                    <span className="ml-auto font-mono">{r.voteCount} ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden"><div className={'h-full ' + (r.isWinner ? 'bg-emerald-500' : 'bg-neutral-400 dark:bg-neutral-600')} style={{ width: pct + '%' }} /></div>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}