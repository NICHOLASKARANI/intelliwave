'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewLotTracePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ batchNumber: '', productName: '', supplierName: '', receivedAt: '', expiryDate: '', patientName: '', quantity: '', status: 'IN_STOCK', notes: '' })

  function update(k: keyof typeof f, v: string) { setF({ ...f, [k]: v }) }

  async function save() {
    if (!f.batchNumber || !f.productName) { setError('Batch and product required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/medical-supplies/lot-trace', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, quantity: f.quantity ? parseInt(f.quantity) : null }) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/medical-supplies/lot-trace')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/medical-supplies/lot-trace" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Lot Trace</h2><p className="text-sm text-neutral-500 mt-1">Register a batch traceability record</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Batch Number *"><input value={f.batchNumber} onChange={e => update('batchNumber', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Product Name *"><input value={f.productName} onChange={e => update('productName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Supplier"><input value={f.supplierName} onChange={e => update('supplierName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Quantity"><input type="number" value={f.quantity} onChange={e => update('quantity', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Received At"><input type="date" value={f.receivedAt} onChange={e => update('receivedAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Expiry Date"><input type="date" value={f.expiryDate} onChange={e => update('expiryDate', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Patient (if dispensed)"><input value={f.patientName} onChange={e => update('patientName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Status"><select value={f.status} onChange={e => update('status', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">{['IN_STOCK','DISPENSED','RECALLED','EXPIRED'].map(s => <option key={s}>{s}</option>)}</select></Field>
        </div>
        <Field label="Notes"><textarea value={f.notes} onChange={e => update('notes', e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Trace</button>
          <Link href="/wavve-si/modules/medical-supplies/lot-trace" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}