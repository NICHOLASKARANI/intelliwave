'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewShipmentPage() {
  const router = useRouter()
  const [vehicles, setVehicles] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ vehicleId: '', customerName: '', customerPhone: '', originAddress: '', destinationAddress: '', cargoDescription: '', weightKg: '', freightAmount: '', pickupAt: '', deliveryAt: '', trackingNumber: '', notes: '' })

  useEffect(() => { authedFetch('/api/wavve-si/fleet/vehicles/list').then(r => r.json()).then(d => setVehicles(d.vehicles || [])).catch(() => {}) }, [])
  function update(k: keyof typeof f, v: string) { setF({ ...f, [k]: v }) }

  async function save() {
    if (!f.customerName.trim()) { setError('Customer name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/fleet/shipments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/fleet/shipments')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/fleet/shipments" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Shipment</h2><p className="text-sm text-neutral-500 mt-1">Create freight shipment</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Vehicle"><select value={f.vehicleId} onChange={e => update('vehicleId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="">Assign later</option>{vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.registrationNumber} ({v.make} {v.model})</option>)}</select></Field>
          <Field label="Customer *"><input value={f.customerName} onChange={e => update('customerName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Customer Phone"><input value={f.customerPhone} onChange={e => update('customerPhone', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Tracking Number"><input value={f.trackingNumber} onChange={e => update('trackingNumber', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Origin Address"><input value={f.originAddress} onChange={e => update('originAddress', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Destination"><input value={f.destinationAddress} onChange={e => update('destinationAddress', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Weight (kg)"><input type="number" value={f.weightKg} onChange={e => update('weightKg', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Freight Amount (KES)"><input type="number" value={f.freightAmount} onChange={e => update('freightAmount', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Pickup At"><input type="datetime-local" value={f.pickupAt} onChange={e => update('pickupAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Delivery At"><input type="datetime-local" value={f.deliveryAt} onChange={e => update('deliveryAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Cargo Description"><textarea value={f.cargoDescription} onChange={e => update('cargoDescription', e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Shipment</button>
          <Link href="/wavve-si/modules/fleet/shipments" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}