'use client'
import { useEffect, useState } from 'react'
import { Vote, Loader2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CastVotePage() {
  const [elections, setElections] = useState<any[]>([])
  const [electionId, setElectionId] = useState('')
  const [positions, setPositions] = useState<any[]>([])
  const [selectedPos, setSelectedPos] = useState<any>(null)
  const [candidates, setCandidates] = useState<any[]>([])
  const [voters, setVoters] = useState<any[]>([])
  const [voterId, setVoterId] = useState('')
  const [ballotId, setBallotId] = useState('')
  const [candidateId, setCandidateId] = useState('')
  const [loading, setLoading] = useState(false)
  const [posting, setPosting] = useState(false)
  const [result, setResult] = useState<any>(null)
  useEffect(() => { authedFetch('/api/wavve-si/voting/elections?status=OPEN').then(r => r.json()).then(j => setElections(j.elections || [])).catch(() => {}) }, [])
  useEffect(() => {
    if (!electionId) { setPositions([]); setSelectedPos(null); setVoters([]); setCandidates([]); return }
    setLoading(true)
    Promise.all([authedFetch('/api/wavve-si/voting/positions?electionId=' + electionId).then(r => r.json()), authedFetch('/api/wavve-si/voting/voters?electionId=' + electionId + '&voted=false').then(r => r.json())])
      .then(([p, v]) => { setPositions(p.positions || []); setVoters(v.voters || []) }).finally(() => setLoading(false))
  }, [electionId])
  useEffect(() => {
    if (!selectedPos) { setCandidates([]); return }
    authedFetch('/api/wavve-si/voting/candidates?positionId=' + selectedPos.id).then(r => r.json()).then(j => setCandidates(j.candidates || [])).catch(() => {})
  }, [selectedPos])
  async function issueBallot() {
    if (!selectedPos) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/voting/ballots', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ electionId, positionId: selectedPos.id }) })
      if (r.ok) { const j = await r.json(); setBallotId(j.ballot.id) }
    } finally { setPosting(false) }
  }
  async function cast() {
    if (!voterId || !ballotId || !candidateId) return
    setPosting(true); setResult(null)
    try {
      const r = await authedFetch('/api/wavve-si/voting/cast', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voterId, ballotId, candidateId }) })
      const j = await r.json()
      if (r.ok) { setResult({ ok: true, hash: j.castHash }); setVoterId(''); setBallotId(''); setCandidateId(''); const vr = await authedFetch('/api/wavve-si/voting/voters?electionId=' + electionId + '&voted=false').then(r => r.json()); setVoters(vr.voters || []) }
      else setResult({ ok: false, error: j.error || 'Failed' })
    } finally { setPosting(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6"><div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center"><Vote className="w-5 h-5 text-indigo-400" /></div><div><h2 className="text-xl font-bold">Cast Vote</h2><p className="text-sm text-neutral-500 mt-1">Issue ballot, select candidate, cast vote (secret ballot)</p></div></div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Open Election"><select value={electionId} onChange={e => { setElectionId(e.target.value); setSelectedPos(null); setResult(null) }} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{elections.map(e => <option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}</select></F>
        {electionId && !loading && (
          <>
            <F label="Position">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {positions.map(p => <button key={p.id} onClick={() => setSelectedPos(p)} className={'p-3 rounded-xl border text-left ' + (selectedPos?.id === p.id ? 'bg-indigo-900/20 border-indigo-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}><div className="font-bold text-sm">{p.name}</div><div className="text-xs text-neutral-500">{p.candidateCount} candidates</div></button>)}
              </div>
            </F>
            {selectedPos && (
              <>
                <F label="1. Select Voter">
                  <select value={voterId} onChange={e => setVoterId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select voter —</option>{voters.map(v => <option key={v.id} value={v.id}>{v.voterNumber} · {v.firstName} {v.lastName}</option>)}</select>
                  {voters.length === 0 && <div className="text-xs text-amber-400 mt-1">No unvoted voters remaining</div>}
                </F>
                <F label="2. Issue Ballot">
                  <button onClick={issueBallot} disabled={posting} className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold disabled:opacity-50">{posting ? '…' : 'Issue New Ballot'}</button>
                  {ballotId && <div className="mt-2 text-xs text-emerald-400 font-mono">Ballot issued: {ballotId.slice(0, 12)}…</div>}
                </F>
                {ballotId && <F label="3. Select Candidate">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {candidates.map(c => <button key={c.id} onClick={() => setCandidateId(c.id)} className={'p-3 rounded-xl border text-left ' + (candidateId === c.id ? 'bg-emerald-900/20 border-emerald-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}><div className="font-bold text-sm">{c.fullName}</div><div className="text-xs text-neutral-500">{c.partyName || c.code}</div></button>)}
                  </div>
                </F>}
                {ballotId && candidateId && <F label="4. Cast Vote">
                  <button onClick={cast} disabled={posting} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-50">{posting ? 'Casting…' : 'Cast Vote'}</button>
                </F>}
                {result && result.ok && <div className="p-3 rounded-xl bg-green-900/20 border border-green-800/40 text-green-400 text-sm">✓ Vote cast · Hash: <span className="font-mono text-xs">{result.hash.slice(0, 20)}…</span></div>}
                {result && !result.ok && <div className="p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">✗ {result.error}</div>}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}