'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, RotateCcw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function LoanDetailPage({ params }: { params: { id: string } }) {
  const [loan, setLoan] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/library/loans/' + params.id); if (!res.ok) throw new Error('Not found'); const j = await res.json(); setLoan(j.loan) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function action(act: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/library/loans/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: act }) }); await load() } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-blue-500" /></div>
  if (error || !loan) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/library/loans" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const isActive = loan.status === 'BORROWED' || loan.status === 'OVERDUE'
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/library/loans" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{loan.bookTitle}</h2><p className="text-sm text-neutral-500 mt-1">{loan.memberName} · {loan.status}</p></div></div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4 space-y-3">
        <Row label="Book" value={`${loan.bookTitle} (${loan.bookAuthor || '—'})`} />
        <Row label="Member" value={`${loan.memberName} ${loan.memberPhone ? '· ' + loan.memberPhone : ''}`} />
        <Row label="Borrowed" value={new Date(loan.borrowedAt).toLocaleString('en-GB')} />
        <Row label="Due" value={new Date(loan.dueAt).toLocaleString('en-GB')} />
        {loan.returnedAt && <Row label="Returned" value={new Date(loan.returnedAt).toLocaleString('en-GB')} />}
        <Row label="Renewals" value={loan.renewedCount} />
        {loan.fineAmount && <Row label="Fine" value={`KES ${Number(loan.fineAmount).toFixed(2)} ${loan.finePaid ? '(paid)' : '(unpaid)'}`} />}
      </div>

      {isActive && <div className="flex gap-3">
        <button onClick={() => action('return')} disabled={saving} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><CheckCircle2 className="w-4 h-4" /> Return</button>
        <button onClick={() => action('renew')} disabled={saving} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><RotateCcw className="w-4 h-4" /> Renew (+14d)</button>
      </div>}
    </div>
  )
}

function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}