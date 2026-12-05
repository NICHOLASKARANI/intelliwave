'use client'
import { useEffect, useState } from 'react'
import { Wallet, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { DECLARED: 'bg-amber-900/20 text-amber-400', PAID: 'bg-green-900/20 text-green-400', CANCELLED: 'bg-neutral-800/40 text-neutral-400' }
export default function DividendsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [members, setMembers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [memberId, setMemberId] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())
  const [kind, setKind] = useState('DIVIDEND')
  const [shares, setShares] = useState(0)
  const [rate, setRate] = useState(0)
  const [amount, setAmount] = useState(0)
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const [a, b] = await Promise.all([authedFetch('/api/wavve-si/sacco/dividends').then(r => r.json()), authedFetch('/api/wavve-si/sacco/members?status=ACTIVE').then(r => r.json())]); setRows(a.dividends || []); setMembers(b.members || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function postDividend() {
    if (!memberId) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/sacco/dividends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId, year, kind, sharesHeld: shares, ratePerSharePct: rate, amountKes: amount }) })
      if (r.ok) { setShowForm(false); setMemberId(''); setShares(0); setAmount(0); await load() }
      else { const j = await r.json().catch(() => ({})); alert(j.error || 'Failed') }
    } finally { setPosting(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Wallet className="w-5 h-5 text-emerald-500" /> Dividends</h2><p className="text-sm text-neutral-500 mt-1">Annual dividends and interest rebates</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-emerald-800/40 bg-emerald-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
            <select value={memberId} onChange={e => setMemberId(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Member —</option>{members.map(m => <option key={m.id} value={m.id}>{m.memberNumber} · {m.firstName} {m.lastName}</option>)}</select>
            <input type="number" placeholder="Year" value={year} onChange={e => setYear(parseInt(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={kind} onChange={e => setKind(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option>DIVIDEND</option><option>INTEREST_REBATE</option></select>
            <input type="number" placeholder="Shares held" value={shares} onChange={e => setShares(parseInt(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Rate per share (%)" value={rate} onChange={e => setRate(parseFloat(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Amount (KES)" value={amount} onChange={e => setAmount(parseFloat(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <button onClick={postDividend} disabled={posting || !memberId} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Posting…' : 'Declare Dividend'}</button>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Member</th><th className="px-4 py-3">Year</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Shares</th><th className="px-4 py-3">Rate</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No dividends</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{r.firstName} {r.lastName}<div className="text-xs text-neutral-500 font-mono">{r.memberNumber}</div></td><td className="px-4 py-3 font-mono">{r.year}</td><td className="px-4 py-3 text-xs">{r.kind}</td><td className="px-4 py-3 font-mono">{r.sharesHeld}</td><td className="px-4 py-3 font-mono text-xs">{Number(r.ratePerSharePct).toFixed(2)}%</td><td className="px-4 py-3 font-mono">KES {Number(r.amountKes).toFixed(0)}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}