'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewDonationPage() {
  const router = useRouter()
  const [donors, setDonors] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [donorId, setDonorId] = useState(''); const [bloodType, setBloodType] = useState('O+')
  const [volumeMl, setVolumeMl] = useState('450'); const [donationType, setDonationType] = useState('VOLUNTARY')
  const [hemoglobinGdl, setHemoglobinGdl] = useState(''); const [donorPaidKes, setDonorPaidKes] = useState(''); const [donorPaymentRef, setDonorPaymentRef] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/blood-bank/donors?status=ACTIVE').then(r => r.json()).then(j => setDonors(j.donors || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!donorId || !bloodType) { setError('Donor and blood type required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/blood-bank/donations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ donorId, bloodType, volumeMl: Number(volumeMl) || 450, donationType, hemoglobinGdl: hemoglobinGdl ? Number(hemoglobinGdl) : null, donorPaidKes: donorPaidKes ? Number(donorPaidKes) : null, donorPaymentRef: donorPaymentRef.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/blood-bank/donations')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/blood-bank/donations" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Donation</h2><p className="text-sm text-neutral-500 mt-1">Record a blood donation</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Donor *</label>
          <select value={donorId} onChange={e => setDonorId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{donors.map(d => <option key={d.id} value={d.id}>{d.fullName} ({d.code}) · {d.bloodType}</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Blood Type *</label>
            <select value={bloodType} onChange={e => setBloodType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Volume (ml)</label><input type="number" value={volumeMl} onChange={e => setVolumeMl(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Donation Type</label>
            <select value={donationType} onChange={e => setDonationType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>VOLUNTARY</option><option>REPLACEMENT</option><option>AUTOLOGOUS</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Hemoglobin (g/dL)</label><input type="number" step="0.1" value={hemoglobinGdl} onChange={e => setHemoglobinGdl(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Donor Paid (KES)</label><input type="number" step="0.01" value={donorPaidKes} onChange={e => setDonorPaidKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Payment Ref (M-Pesa)</label><input value={donorPaymentRef} onChange={e => setDonorPaymentRef(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/blood-bank/donations" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}