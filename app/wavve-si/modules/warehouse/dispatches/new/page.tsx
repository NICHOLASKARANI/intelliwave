'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Plus, Trash2, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Line { productName: string; sku: string; quantity: number }

export default function NewDispatchPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [carrier, setCarrier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<Line[]>([{ productName: '', sku: '', quantity: 1 }])

  function addLine() { setLines([...lines, { productName: '', sku: '', quantity: 1 }]) }
  function removeLine(i: number) { setLines(lines.filter((_, idx) => idx !== i)) }
  function updateLine(i: number, field: keyof Line, value: any) { const next = [...lines]; (next[i] as any)[field] = value; setLines(next) }

  async function save() {
    if (lines.length === 0 || !lines[0].productName.trim()) { setError('At least one product required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/warehouse/dispatches', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: customerName.trim() || null, carrier: carrier.trim() || null, trackingNumber: trackingNumber.trim() || null, notes: notes.trim() || null, lines: lines.filter(l => l.productName.trim()).map(l => ({ productName: l.productName.trim(), sku: l.sku.trim() || null, quantity: Number(l.quantity) })) }),
      })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/warehouse/dispatches')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/warehouse/dispatches" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Dispatch</h2><p className="text-sm text-neutral-500 mt-1">Create outbound shipment</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Customer"><input value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Carrier"><input value={carrier} onChange={e => setCarrier(e.target.value)} placeholder="e.g., G4S, DHL" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Tracking Number"><input value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Notes"><input value={notes} onChange={e => setNotes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold">Products to Ship *</h3>
            <button onClick={addLine} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> Add</button>
          </div>
          {lines.map((l, i) => (
            <div key={i} className="p-3 mb-2 rounded-xl border border-neutral-200 dark:border-neutral-800">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input placeholder="Product name *" value={l.productName} onChange={e => updateLine(i, 'productName', e.target.value)} className="md:col-span-2 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <input placeholder="SKU" value={l.sku} onChange={e => updateLine(i, 'sku', e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <div className="flex items-center gap-2">
                  <input type="number" placeholder="Qty" value={l.quantity} onChange={e => updateLine(i, 'quantity', parseInt(e.target.value) || 0)} className="flex-1 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                  <button onClick={() => removeLine(i)} className="p-1.5 text-red-400 hover:bg-red-900/20 rounded"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Dispatch</button>
          <Link href="/wavve-si/modules/warehouse/dispatches" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}