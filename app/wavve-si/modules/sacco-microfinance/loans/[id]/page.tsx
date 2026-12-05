'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus, HeartHandshake } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function LoanDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [showRepay, setShowRepay] = useState(false)
  const [repayAmount, setRepayAmount] = useState(0)
  const [repayPrincipal, setRepayPrincipal] = useState(0)
  const [repayInterest, setRepayInterest] = useState(0)
  const [repayRef, setRepayRef] = useState('')
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/sacco/loans/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/sacco/loans/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  async function recordRepayment() {
    if (!repayAmount || repayAmount <= 0) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/sacco/loans/' + params.id + '/repayments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amountKes: repayAmount, principalKes: repayPrincipal, interestKes: repayInterest, reference: repayRef.trim() || null }) })
      if (r.ok) { setShowRepay(false); setRepayAmount(0); setRepayPrincipal(0); setRepayInterest(0); setRepayRef(''); await load() }
    } finally { setPosting(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { loan: l, repayments, guarantors } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/sacco-microfinance/loans" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{l.loanNumber} Ã¢â‚¬â€ {l.firstName} {l.lastName}</h2><p className="text-sm text-neutral-500 mt-1">{l.product} Ã‚Â· {l.status} Ã‚Â· {l.memberNumber}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <Info label="Principal" value={'KES ' + Number(l.principalKes).toFixed(0)} />
        <Info label="Interest Rate" value={Number(l.interestRatePct).toFixed(2) + '%'} />
        <Info label="Term" value={l.termMonths + ' months'} />
        <Info label="Outstanding" value={'KES ' + Number(l.outstandingKes).toFixed(0)} />
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['PENDING','APPROVED','DISBURSED','REPAYING','PAID','DEFAULTED','WRITTEN_OFF'].map(st => <button key={st} onClick={() => changeStatus(st)} disabled={saving || l.status === st} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (l.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{st}</button>)}
      </div>
      {(l.status === 'DISBURSED' || l.status === 'REPAYING') && !showRepay && (
        <button onClick={() => setShowRepay(true)} className="mb-4 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Record Repayment</button>
      )}
      {showRepay && (
        <div className="rounded-2xl border border-emerald-800/40 bg-emerald-900/10 p-4 mb-4">
          <h3 className="text-sm font-bold mb-3">New Repayment</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
            <input type="number" placeholder="Amount (KES)" value={repayAmount} onChange={e => setRepayAmount(parseFloat(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Principal" value={repayPrincipal} onChange={e => setRepayPrincipal(parseFloat(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Interest" value={repayInterest} onChange={e => setRepayInterest(parseFloat(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Reference" value={repayRef} onChange={e => setRepayRef(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2"><button onClick={recordRepayment} disabled={posting || !repayAmount} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'PostingÃ¢â‚¬Â¦' : 'Post'}</button><button onClick={() => setShowRepay(false)} className="px-4 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-bold">Cancel</button></div>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Repayments ({repayments.length})</h3>
          {repayments.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : repayments.map((r: any) => (<div key={r.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="text-neutral-500">{new Date(r.paidAt).toLocaleDateString('en-GB')}</span><span className="font-mono font-bold">KES {Number(r.amountKes).toFixed(0)}</span><span className="ml-auto font-mono text-neutral-500">Ã¢â€ â€™ KES {Number(r.outstandingAfterKes).toFixed(0)}</span></div></div>))}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><HeartHandshake className="w-4 h-4 text-amber-500" /> Guarantors ({guarantors.length})</h3>
          {guarantors.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : guarantors.map((g: any) => (<div key={g.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{g.firstName} {g.lastName}</span><span className="text-neutral-500 font-mono">{g.memberNumber}</span><span className="ml-auto font-mono">KES {Number(g.amountKes).toFixed(0)}</span></div><div className="text-neutral-500 mt-0.5">{g.status}</div></div>))}
        </div>
      </div>
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm font-mono">{value}</div></div>)
}