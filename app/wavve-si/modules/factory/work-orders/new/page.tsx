'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewWorkOrderPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [machines, setMachines] = useState<any[]>([])
  const [f, setF] = useState({ productName: '', quantity: 1, machineId: '', priority: 'NORMAL', scheduledStart: '', scheduledEnd: '', notes: '' })
  const set = (k: string, v: any) => setF(p => ({ ...p, [k]: v }))
  useEffect(() => { authedFetch('/api/wavve-si/factory/machines').then(r => r.json()).then(j => setMachines(j.machines || [])).catch(() => {}) }, [])
  async function save() {
    setError('')
    if (!f.productName.trim() || !f.quantity) { setError('Product and quantity required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/factory/work-orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productName: f.productName.trim(), quantity: Number(f.quantity), machineId: f.machineId || null, priority: f.priority, scheduledStart: f.scheduledStart ? new Date(f.scheduledStart).toISOString() : null, scheduledEnd: f.scheduledEnd ? new Date(f.scheduledEnd).toISOString() : null, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/factory/work-orders')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/factory/work-orders" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Work Order</h2><p className="text-sm text-neutral-500 mt-1">Schedule a production run</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Product Name *"><input value={f.productName} onChange={e => set('productName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Quantity *"><input type="number" min={1} value={f.quantity} onChange={e => set('quantity', parseInt(e.target.value) || 0)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Machine"><select value={f.machineId} onChange={e => set('machineId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Unassigned —</option>{machines.map(m => <option key={m.id} value={m.id}>{m.name} ({m.code})</option>)}</select></Field>
          <Field label="Priority"><select value={f.priority} onChange={e => set('priority', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Scheduled Start"><input type="datetime-local" value={f.scheduledStart} onChange={e => set('scheduledStart', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Scheduled End"><input type="datetime-local" value={f.scheduledEnd} onChange={e => set('scheduledEnd', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
        </div>
        <Field label="Notes"><textarea rows={3} value={f.notes} onChange={e => set('notes', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Work Order</button>
          <Link href="/wavve-si/modules/factory/work-orders" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}