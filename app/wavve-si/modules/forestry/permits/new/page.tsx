'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewPermitPage() {
  const router = useRouter()
  const [stands, setStands] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [standId, setStandId] = useState(''); const [permitType, setPermitType] = useState('HARVEST')
  const [holderName, setHolderName] = useState(''); const [holderPhone, setHolderPhone] = useState(''); const [kfsLicenseNo, setKfsLicenseNo] = useState('')
  const [volumeM3, setVolumeM3] = useState(''); const [species, setSpecies] = useState('')
  const [validFrom, setValidFrom] = useState(new Date().toISOString().slice(0,10)); const [validTo, setValidTo] = useState(new Date(Date.now() + 90*864e5).toISOString().slice(0,10))
  const [feeKes, setFeeKes] = useState(''); const [paymentRef, setPaymentRef] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/forestry/stands').then(r => r.json()).then(j => setStands(j.stands || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!standId || !holderName.trim() || !volumeM3 || !feeKes) { setError('Required fields missing'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/forestry/permits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ standId, permitType, holderName: holderName.trim(), holderPhone: holderPhone.trim() || null, kfsLicenseNo: kfsLicenseNo.trim() || null, volumeM3: Number(volumeM3), species: species.trim() || null, validFrom, validTo, feeKes: Number(feeKes), paymentRef: paymentRef.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/forestry/permits')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/forestry/permits" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Permit</h2><p className="text-sm text-neutral-500 mt-1">Harvest, transport, export</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Stand *</label>
          <select value={standId} onChange={e => setStandId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{stands.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Permit Type</label>
            <select value={permitType} onChange={e => setPermitType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>HARVEST</option><option>TRANSPORT</option><option>EXPORT</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Holder Name *</label><input value={holderName} onChange={e => setHolderName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Holder Phone</label><input value={holderPhone} onChange={e => setHolderPhone(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">KFS License No</label><input value={kfsLicenseNo} onChange={e => setKfsLicenseNo(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Volume (m³) *</label><input type="number" step="0.01" value={volumeM3} onChange={e => setVolumeM3(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Species</label><input value={species} onChange={e => setSpecies(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Valid From</label><input type="date" value={validFrom} onChange={e => setValidFrom(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Valid To</label><input type="date" value={validTo} onChange={e => setValidTo(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Fee KES *</label><input type="number" step="0.01" value={feeKes} onChange={e => setFeeKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Payment Ref (M-Pesa)</label><input value={paymentRef} onChange={e => setPaymentRef(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Issue</button>
          <Link href="/wavve-si/modules/forestry/permits" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}