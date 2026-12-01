'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewReservationPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [vehicles, setVehicles] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [drivers, setDrivers] = useState<any[]>([])
  const [f, setF] = useState({ vehicleId: '', customerId: '', driverId: '', startAt: '', endAt: '', pickupLocation: '', returnLocation: '', depositKes: 0, notes: '' })
  const s = (k: string, v: any) => setF(p => ({ ...p, [k]: v }))
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/rental/vehicles?status=AVAILABLE').then(r => r.json()),
      authedFetch('/api/wavve-si/rental/customers').then(r => r.json()),
      authedFetch('/api/wavve-si/rental/drivers?status=ACTIVE').then(r => r.json()),
    ]).then(([v, c, d]) => { setVehicles(v.vehicles || []); setCustomers(c.customers || []); setDrivers(d.drivers || []) }).catch(() => {})
  }, [])
  async function save() {
    setError('')
    if (!f.vehicleId || !f.customerId || !f.startAt || !f.endAt) { setError('Vehicle, customer, start and end required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/rental/reservations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vehicleId: f.vehicleId, customerId: f.customerId, driverId: f.driverId || null, startAt: new Date(f.startAt).toISOString(), endAt: new Date(f.endAt).toISOString(), pickupLocation: f.pickupLocation.trim() || null, returnLocation: f.returnLocation.trim() || null, depositKes: Number(f.depositKes), notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/car-booking-rental/reservations')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/car-booking-rental/reservations" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Reservation</h2><p className="text-sm text-neutral-500 mt-1">Book a vehicle</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Vehicle *"><select value={f.vehicleId} onChange={e => s('vehicleId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.registration} · {v.make} {v.model} · KES {Number(v.dailyRateKes).toFixed(0)}/day</option>)}</select></F>
        <F label="Customer *"><select value={f.customerId} onChange={e => s('customerId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name} · {c.phone || c.email || '—'}</option>)}</select></F>
        <F label="Driver (optional)"><select value={f.driverId} onChange={e => s('driverId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Self-drive —</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.phone || '—'})</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Start *"><input type="datetime-local" value={f.startAt} onChange={e => s('startAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="End *"><input type="datetime-local" value={f.endAt} onChange={e => s('endAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Pickup Location"><input value={f.pickupLocation} onChange={e => s('pickupLocation', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Return Location"><input value={f.returnLocation} onChange={e => s('returnLocation', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Deposit (KES)"><input type="number" value={f.depositKes} onChange={e => s('depositKes', parseFloat(e.target.value)||0)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => s('notes', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Book</button><Link href="/wavve-si/modules/car-booking-rental/reservations" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}