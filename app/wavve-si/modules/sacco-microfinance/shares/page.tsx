'use client'
import { useEffect, useState } from 'react'
import { Coins, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function SharesPage() {
  const [rows, setRows] = useState<any[]>([])
  const [members, setMembers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [memberId, setMemberId] = useState('')
  const [delta, setDelta] = useState(0)
  const [price, setPrice] = useState(100)
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const [a, b] = await Promise.all([authedFetch('/api/wavve-si/sacco/shares').then(r => r.json()), authedFetch('/api/wavve-si/sacco/members?status=ACTIVE').then(r => r.json())]); setRows(a.shares || []); setMembers(b.members || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function postShare() {
    if (!memberId || !delta) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/sacco/shares', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId, sharesDelta: delta, pricePerShareKes: price }) })
      if (r.ok) { setShowForm(false); setMemberId(''); setDelta(0); await load() }
    } finally { setPosting(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Coins className="w-5 h-5 text-emerald-500" /> Share Transactions</h2><p className="text-sm text-neutral-500 mt-1">Buy/sell share capital</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-emerald-800/40 bg-emerald-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
            <select value={memberId} onChange={e => setMemberId(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Member —</option>{members.map(m => <option key={m.id} value={m.id}>{m.memberNumber} · {m.firstName} {m.lastName}</option>)}</select>
            <input type="number" placeholder="Shares (± count)" value={delta} onChange={e => setDelta(parseInt(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Price/share" value={price} onChange={e => setPrice(parseFloat(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <button onClick={postShare} disabled={posting || !memberId || !delta} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Posting…' : 'Post Transaction'}</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Member</th><th className="px-4 py-3">Delta</th><th className="px-4 py-3">Price/Share</th><th className="px-4 py-3">Total</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No share transactions</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-xs">{new Date(r.transactionAt).toLocaleDateString('en-GB')}</td><td className="px-4 py-3 font-bold">{r.firstName} {r.lastName}<div className="text-xs text-neutral-500 font-mono">{r.memberNumber}</div></td><td className="px-4 py-3"><span className={'font-mono ' + (r.sharesDelta > 0 ? 'text-green-400' : 'text-red-400')}>{r.sharesDelta > 0 ? '+' : ''}{r.sharesDelta}</span></td><td className="px-4 py-3 font-mono text-xs">KES {Number(r.pricePerShareKes).toFixed(0)}</td><td className="px-4 py-3 font-mono">KES {Number(r.totalKes).toFixed(0)}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}