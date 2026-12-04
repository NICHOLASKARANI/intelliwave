'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewUnitPage() {
  const router = useRouter()
  const [donations, setDonations] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [donationId, setDonationId] = useState(''); const [bloodType, setBloodType] = useState('O+')
  const [component, setComponent] = useState('WHOLE'); const [volumeMl, setVolumeMl] = useState('450')
  const [expiresAt, setExpiresAt] = useState(''); const [storageLocation, setStorageLocation] = useState(''); const [costKes, setCostKes] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/blood-bank/donations').then(r => r.json()).then(j => setDonations(j.donations || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!donationId || !bloodType || !volumeMl || !expiresAt) { setError('All required fields needed'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/blood-bank/units', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ donationId, bloodType, component, volumeMl: Number(volumeMl), expiresAt, storageLocation: storageLocation.trim() || null, costKes: costKes ? Number(costKes) : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/blood-bank/units')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/blood-bank/units" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Blood Unit</h2><p className="text-sm text-neutral-500 mt-1">Create inventory unit</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Donation *</label>
          <select value={donationId} onChange={e => setDonationId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{donations.map(d => <option key={d.id} value={d.id}>{d.donationNo} ({d.bloodType})</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Blood Type *</label>
            <select value={bloodType} onChange={e => setBloodType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Component</label>
            <select value={component} onChange={e => setComponent(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>WHOLE</option><option>PRBC</option><option>PLATELETS</option><option>PLASMA</option><option>CRYO</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Volume (ml) *</label><input type="number" value={volumeMl} onChange={e => setVolumeMl(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Expires *</label><input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Storage Location</label><input value={storageLocation} onChange={e => setStorageLocation(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Cost KES</label><input type="number" step="0.01" value={costKes} onChange={e => setCostKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/blood-bank/units" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}