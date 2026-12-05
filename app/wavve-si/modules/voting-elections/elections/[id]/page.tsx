'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ElectionDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [showAddPos, setShowAddPos] = useState(false)
  const [posName, setPosName] = useState('')
  const [posCode, setPosCode] = useState('')
  const [posSeats, setPosSeats] = useState(1)
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/voting/elections/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/voting/elections/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  async function addPosition() {
    if (!posName.trim() || !posCode.trim()) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/voting/positions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ electionId: params.id, name: posName.trim(), code: posCode.trim(), seatsAvailable: posSeats }) })
      if (r.ok) { setShowAddPos(false); setPosName(''); setPosCode(''); setPosSeats(1); await load() }
      else { const j = await r.json().catch(() => ({})); alert(j.error || 'Failed') }
    } finally { setPosting(false) }
  }
  async function tally() {
    if (!confirm('Tally this election? This will compute winners.')) return
    setSaving(true)
    try { const r = await authedFetch('/api/wavve-si/voting/tally', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ electionId: params.id }) }); if (r.ok) await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-indigo-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { election: e, positions, stats } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/voting-elections/elections" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{e.code} — {e.name}</h2><p className="text-sm text-neutral-500 mt-1">{e.kind} · {e.status} · {new Date(e.opensAt).toLocaleString('en-GB')} → {new Date(e.closesAt).toLocaleString('en-GB')}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <Stat label="Voters" value={String(stats.totalVoters)} sub={`${stats.voted} voted`} />
        <Stat label="Positions" value={String(positions.length)} />
        <Stat label="Candidates" value={String(stats.activeCandidates)} />
        <Stat label="Turnout" value={stats.totalVoters > 0 ? Math.round((stats.voted / stats.totalVoters) * 100) + '%' : '—'} />
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['DRAFT','OPEN','CLOSED','TALLIED','PUBLISHED','CANCELLED'].map(st => <button key={st} onClick={() => changeStatus(st)} disabled={saving || e.status === st} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (e.status === st ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{st}</button>)}
        {(e.status === 'CLOSED' || e.status === 'OPEN') && <button onClick={tally} disabled={saving} className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50">Tally Now</button>}
        <Link href={'/wavve-si/modules/voting-elections/results?electionId=' + e.id} className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">View Results</Link>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold">Positions ({positions.length})</h3>
          {e.status === 'DRAFT' && <button onClick={() => setShowAddPos(!showAddPos)} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> Add Position</button>}
        </div>
        {showAddPos && (
          <div className="mb-3 p-3 rounded-xl bg-indigo-900/10 border border-indigo-800/30">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
              <input placeholder="Position name" value={posName} onChange={e => setPosName(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
              <input placeholder="Code (e.g. CHAIR)" value={posCode} onChange={e => setPosCode(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
              <input type="number" placeholder="Seats" value={posSeats} onChange={e => setPosSeats(parseInt(e.target.value)||1)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            </div>
            <button onClick={addPosition} disabled={posting || !posName || !posCode} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Creating…' : 'Create Position'}</button>
          </div>
        )}
        {positions.length === 0 ? <div className="text-sm text-neutral-500 py-2">No positions yet</div> : positions.map((p: any) => (
          <div key={p.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
            <span className="font-bold">{p.name}</span>
            <span className="text-neutral-500 font-mono">{p.code}</span>
            <span className="text-neutral-500">{p.seatsAvailable} seat(s)</span>
            <span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{p.candidateCount} candidates</span>
            <span className="px-2 py-0.5 rounded bg-emerald-900/20 text-emerald-400">{p.votesCast} votes</span>
          </div>
        ))}
      </div>
    </div>
  )
}
function Stat({ label, value, sub }: any) { return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-lg font-mono font-bold">{value}</div>{sub && <div className="text-xs text-neutral-500 mt-1">{sub}</div>}</div>) }