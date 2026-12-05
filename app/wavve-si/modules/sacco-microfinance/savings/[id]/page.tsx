'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const TC: Record<string, string> = { DEPOSIT: 'text-green-400', WITHDRAWAL: 'text-red-400', INTEREST: 'text-emerald-400', FEE: 'text-amber-400', ADJUSTMENT: 'text-neutral-400' }
export default function SavingsDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [type, setType] = useState('DEPOSIT')
  const [amount, setAmount] = useState(0)
  const [ref, setRef] = useState('')
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/sacco/savings/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function postTxn() {
    if (!amount || amount <= 0) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/sacco/savings/' + params.id + '/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, amountKes: amount, reference: ref.trim() || null }) })
      if (r.ok) { setShowForm(false); setAmount(0); setRef(''); await load() }
      else { const j = await r.json().catch(() => ({})); alert(j.error || 'Failed') }
    } finally { setPosting(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { account: a, transactions } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/sacco-microfinance/savings" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{a.accountNumber} — {a.firstName} {a.lastName}</h2><p className="text-sm text-neutral-500 mt-1">{a.accountType} · {a.status} · {a.memberNumber}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="p-4 rounded-xl border border-emerald-800/40 bg-emerald-900/10">
          <div className="text-xs uppercase font-bold text-emerald-400 mb-1">Current Balance</div>
          <div className="text-2xl font-mono font-bold text-emerald-400">KES {Number(a.balanceKes).toFixed(0)}</div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">Interest Rate</div><div className="text-lg font-mono">{Number(a.interestRatePct).toFixed(2)}%</div></div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">Transactions</div><div className="text-lg font-mono">{transactions.length}</div></div>
      </div>
      {a.status === 'ACTIVE' && !showForm && <button onClick={() => setShowForm(true)} className="mb-4 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Transaction</button>}
      {showForm && (
        <div className="rounded-2xl border border-emerald-800/40 bg-emerald-900/10 p-4 mb-4">
          <h3 className="text-sm font-bold mb-3">Post Transaction</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
            <select value={type} onChange={e => setType(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['DEPOSIT','WITHDRAWAL','INTEREST','FEE','ADJUSTMENT'].map(t => <option key={t}>{t}</option>)}</select>
            <input type="number" placeholder="Amount (KES)" value={amount} onChange={e => setAmount(parseFloat(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Reference" value={ref} onChange={e => setRef(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2"><button onClick={postTxn} disabled={posting || !amount} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Posting…' : 'Post'}</button><button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-bold">Cancel</button></div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        <h3 className="text-sm font-bold mb-3">Recent Transactions</h3>
        {transactions.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : transactions.map((t: any) => (
          <div key={t.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
            <span className="text-neutral-500 w-32">{new Date(t.transactionAt).toLocaleString('en-GB')}</span>
            <span className={'font-bold ' + (TC[t.type] || '')}>{t.type}</span>
            <span className="ml-auto font-mono">KES {Number(t.amountKes).toFixed(0)}</span>
            <span className="font-mono text-neutral-500">→ KES {Number(t.balanceAfterKes).toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}