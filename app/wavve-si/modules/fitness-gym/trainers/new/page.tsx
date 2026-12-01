'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewTrainerPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ name: '', email: '', phone: '', specialty: 'GENERAL', hourlyRateKes: 0, bio: '' })
  async function save() {
    setError('')
    if (!f.name.trim()) { setError('Name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/gym/trainers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), email: f.email.trim() || null, phone: f.phone.trim() || null, specialty: f.specialty, hourlyRateKes: f.hourlyRateKes ? Number(f.hourlyRateKes) : null, bio: f.bio.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/fitness-gym/trainers')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/fitness-gym/trainers" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Add Trainer</h2><p className="text-sm text-neutral-500 mt-1">Register a new trainer</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Name *"><input value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Specialty"><select value={f.specialty} onChange={e => setF({...f, specialty: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['STRENGTH','YOGA','PILATES','HIIT','CARDIO','CROSSFIT','GENERAL'].map(s => <option key={s}>{s}</option>)}</select></F>
          <F label="Email"><input type="email" value={f.email} onChange={e => setF({...f, email: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Phone"><input value={f.phone} onChange={e => setF({...f, phone: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Hourly Rate (KES)"><input type="number" value={f.hourlyRateKes} onChange={e => setF({...f, hourlyRateKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Bio"><textarea rows={2} value={f.bio} onChange={e => setF({...f, bio: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Add Trainer</button><Link href="/wavve-si/modules/fitness-gym/trainers" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}