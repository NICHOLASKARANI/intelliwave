'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewAssessmentPage() {
  const router = useRouter()
  const [rates, setRates] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [rateId, setRateId] = useState(''); const [payerName, setPayerName] = useState(''); const [payerPhone, setPayerPhone] = useState('')
  const [propertyRef, setPropertyRef] = useState(''); const [county, setCounty] = useState(''); const [ward, setWard] = useState('')
  const [baseValueKes, setBaseValueKes] = useState(''); const [computedKes, setComputedKes] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/municipal-revenue/rates?status=ACTIVE').then(r => r.json()).then(j => setRates(j.rates || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!rateId || !payerName.trim() || !computedKes) { setError('Rate, payer, computed required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/municipal-revenue/assessments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rateId, payerName: payerName.trim(), payerPhone: payerPhone.trim() || null, propertyRef: propertyRef.trim() || null, county: county.trim() || null, ward: ward.trim() || null, baseValueKes: baseValueKes ? Number(baseValueKes) : null, computedKes: Number(computedKes) }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/municipal-revenue/assessments')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/municipal-revenue/assessments" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Assessment</h2><p className="text-sm text-neutral-500 mt-1">Issue a property bill</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Rate *</label>
          <select value={rateId} onChange={e => setRateId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select rate —</option>{rates.map(r => <option key={r.id} value={r.id}>{r.name} ({r.code})</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Payer Name *</label><input value={payerName} onChange={e => setPayerName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Payer Phone</label><input value={payerPhone} onChange={e => setPayerPhone(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Property Ref</label><input value={propertyRef} onChange={e => setPropertyRef(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">County</label><input value={county} onChange={e => setCounty(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Ward</label><input value={ward} onChange={e => setWard(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Base Value KES</label><input type="number" value={baseValueKes} onChange={e => setBaseValueKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Computed KES *</label><input type="number" step="0.01" value={computedKes} onChange={e => setComputedKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/municipal-revenue/assessments" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}