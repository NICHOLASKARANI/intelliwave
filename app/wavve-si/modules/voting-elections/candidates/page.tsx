'use client'
import { useEffect, useState } from 'react'
import { UserCheck, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CandidatesPage() {
  const [rows, setRows] = useState<any[]>([])
  const [elections, setElections] = useState<any[]>([])
  const [positions, setPositions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [electionId, setElectionId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ electionId: '', positionId: '', fullName: '', code: '', bio: '', partyName: '' })
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (electionId) params.set('electionId', electionId)
      const [c, e] = await Promise.all([authedFetch('/api/wavve-si/voting/candidates?' + params).then(r => r.json()), authedFetch('/api/wavve-si/voting/elections').then(r => r.json())])
      setRows(c.candidates || []); setElections(e.elections || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [electionId])
  useEffect(() => {
    if (form.electionId) authedFetch('/api/wavve-si/voting/positions?electionId=' + form.electionId).then(r => r.json()).then(j => setPositions(j.positions || [])).catch(() => {})
    else setPositions([])
  }, [form.electionId])
  async function create() {
    if (!form.electionId || !form.positionId || !form.fullName.trim() || !form.code.trim()) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/voting/candidates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ electionId: form.electionId, positionId: form.positionId, fullName: form.fullName.trim(), code: form.code.trim(), bio: form.bio.trim() || null, partyName: form.partyName.trim() || null }) })
      if (r.ok) { setShowForm(false); setForm({ electionId: '', positionId: '', fullName: '', code: '', bio: '', partyName: '' }); await load() }
      else { const j = await r.json().catch(() => ({})); alert(j.error || 'Failed') }
    } finally { setPosting(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><UserCheck className="w-5 h-5 text-indigo-500" /> Candidates</h2><p className="text-sm text-neutral-500 mt-1">Candidate roster</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="mb-4">
        <select value={electionId} onChange={e => setElectionId(e.target.value)} className="px-3 py-2 rounded-lg text-sm border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
          <option value="">All elections</option>
          {elections.map(e => <option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}
        </select>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-indigo-800/40 bg-indigo-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
            <select value={form.electionId} onChange={e => setForm({...form, electionId: e.target.value, positionId: ''})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Election —</option>{elections.map(e => <option key={e.id} value={e.id}>{e.code}</option>)}</select>
            <select value={form.positionId} onChange={e => setForm({...form, positionId: e.target.value})} disabled={!form.electionId} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Position —</option>{positions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <input placeholder="Candidate full name" value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Code" value={form.code} onChange={e => setForm({...form, code: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Party (optional)" value={form.partyName} onChange={e => setForm({...form, partyName: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Bio (optional)" value={form.bio} onChange={e => setForm({...form, bio: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <button onClick={create} disabled={posting || !form.electionId || !form.positionId || !form.fullName || !form.code} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Creating…' : 'Add Candidate'}</button>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Position</th><th className="px-4 py-3">Party</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No candidates</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs text-indigo-400">{r.code}</td><td className="px-4 py-3 font-bold">{r.fullName}</td><td className="px-4 py-3 text-xs">{r.positionName}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.partyName || '—'}</td><td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-xs bg-green-900/20 text-green-400">{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}