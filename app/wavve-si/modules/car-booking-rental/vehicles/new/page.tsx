'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewVehiclePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ registration: '', make: '', model: '', year: '', category: 'SEDAN', transmission: 'AUTO', fuelType: 'PETROL', seats: 5, dailyRateKes: 0, mileageKm: 0, insuranceExpiry: '', inspectionExpiry: '', notes: '' })
  const s = (k: string, v: any) => setF(p => ({ ...p, [k]: v }))
  async function save() {
    setError('')
    if (!f.registration.trim() || !f.make.trim() || !f.model.trim() || !f.dailyRateKes) { setError('Registration, make, model, and rate required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/rental/vehicles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registration: f.registration.trim(), make: f.make.trim(), model: f.model.trim(), year: f.year ? parseInt(f.year) : null, category: f.category, transmission: f.transmission, fuelType: f.fuelType, seats: Number(f.seats), dailyRateKes: Number(f.dailyRateKes), mileageKm: Number(f.mileageKm), insuranceExpiry: f.insuranceExpiry ? new Date(f.insuranceExpiry).toISOString() : null, inspectionExpiry: f.inspectionExpiry ? new Date(f.inspectionExpiry).toISOString() : null, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/car-booking-rental/vehicles')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/car-booking-rental/vehicles" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Add Vehicle</h2><p className="text-sm text-neutral-500 mt-1">Expand the fleet</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Registration *"><input value={f.registration} onChange={e => s('registration', e.target.value)} placeholder="KDA 123A" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></F>
          <F label="Category"><select value={f.category} onChange={e => s('category', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['SEDAN','SUV','VAN','PICKUP','LUXURY','BUS','MOTORBIKE'].map(c => <option key={c}>{c}</option>)}</select></F>
          <F label="Make *"><input value={f.make} onChange={e => s('make', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Model *"><input value={f.model} onChange={e => s('model', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Year"><input type="number" value={f.year} onChange={e => s('year', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Seats"><input type="number" value={f.seats} onChange={e => s('seats', parseInt(e.target.value)||0)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Transmission"><select value={f.transmission} onChange={e => s('transmission', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['AUTO','MANUAL'].map(t => <option key={t}>{t}</option>)}</select></F>
          <F label="Fuel"><select value={f.fuelType} onChange={e => s('fuelType', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['PETROL','DIESEL','ELECTRIC','HYBRID'].map(t => <option key={t}>{t}</option>)}</select></F>
          <F label="Daily Rate (KES) *"><input type="number" value={f.dailyRateKes} onChange={e => s('dailyRateKes', parseFloat(e.target.value)||0)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Mileage (km)"><input type="number" value={f.mileageKm} onChange={e => s('mileageKm', parseInt(e.target.value)||0)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Insurance Expiry"><input type="date" value={f.insuranceExpiry} onChange={e => s('insuranceExpiry', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Inspection Expiry"><input type="date" value={f.inspectionExpiry} onChange={e => s('inspectionExpiry', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => s('notes', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Add Vehicle</button><Link href="/wavve-si/modules/car-booking-rental/vehicles" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}