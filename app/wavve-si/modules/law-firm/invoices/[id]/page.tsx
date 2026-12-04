'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const [i, setI] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/law/invoices/' + params.id); if (!r.ok) throw new Error('Not found'); const j = await r.json(); setI(j.invoice) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function setStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/law/invoices/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-slate-400" /></div>
  if (!i) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/law-firm/invoices" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{i.invoiceNumber} — {i.clientName}</h2><p className="text-sm text-neutral-500 mt-1">{i.status} · Issued {new Date(i.issueDate).toLocaleDateString('en-GB')}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <Info label="Subtotal" value={'KES ' + Number(i.subtotalKes).toFixed(2)} />
        <Info label="Tax" value={'KES ' + Number(i.taxKes).toFixed(2)} />
        <Info label="Total" value={'KES ' + Number(i.totalKes).toFixed(2)} />
        <Info label="Due" value={i.dueDate ? new Date(i.dueDate).toLocaleDateString('en-GB') : '—'} />
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['DRAFT','ISSUED','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED'].map(s => <button key={s} onClick={() => setStatus(s)} disabled={saving || i.status === s} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (i.status === s ? 'bg-slate-600 text-white border-slate-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s}</button>)}
      </div>
      {i.status === 'PAID' && <div className="p-3 rounded-xl bg-green-900/20 border border-green-800/40 text-green-400 text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> Paid {i.paidAt && new Date(i.paidAt).toLocaleDateString('en-GB')}</div>}
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm font-mono">{value}</div></div>)
}