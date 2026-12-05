'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewPlantingPage() {
  const router = useRouter()
  const [farms, setFarms] = useState<any[]>([])
  const [fields, setFields] = useState<any[]>([])
  const [crops, setCrops] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ farmId: '', fieldId: '', cropId: '', plantedAt: '', seedRateKg: 0, expectedHarvestAt: '', notes: '' })
  useEffect(() => {
    Promise.all([authedFetch('/api/wavve-si/agri/farms').then(r => r.json()), authedFetch('/api/wavve-si/agri/crops').then(r => r.json())])
      .then(([a, c]) => { setFarms(a.farms || []); setCrops(c.crops || []) }).catch(() => {})
  }, [])
  useEffect(() => {
    if (f.farmId) authedFetch('/api/wavve-si/agri/fields?farmId=' + f.farmId).then(r => r.json()).then(j => setFields(j.fields || [])).catch(() => {})
    else setFields([])
  }, [f.farmId])
  async function save() {
    setError('')
    if (!f.farmId || !f.fieldId || !f.cropId || !f.plantedAt) { setError('Farm, field, crop and planted date required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/agri/plantings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: f.farmId, fieldId: f.fieldId, cropId: f.cropId, plantedAt: new Date(f.plantedAt).toISOString(), seedRateKg: f.seedRateKg || null, expectedHarvestAt: f.expectedHarvestAt ? new Date(f.expectedHarvestAt).toISOString() : null, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/agriculture-agribusiness/plantings')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/agriculture-agribusiness/plantings" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Planting</h2><p className="text-sm text-neutral-500 mt-1">Record a planting cycle</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Farm *"><select value={f.farmId} onChange={e => setF({...f, farmId: e.target.value, fieldId: ''})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{farms.map(x => <option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}</select></F>
        <F label="Field *"><select value={f.fieldId} onChange={e => setF({...f, fieldId: e.target.value})} disabled={!f.farmId} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{fields.map(x => <option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}</select></F>
        <F label="Crop *"><select value={f.cropId} onChange={e => setF({...f, cropId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{crops.map(x => <option key={x.id} value={x.id}>{x.name} ({x.category})</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Planted At *"><input type="date" value={f.plantedAt} onChange={e => setF({...f, plantedAt: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Expected Harvest"><input type="date" value={f.expectedHarvestAt} onChange={e => setF({...f, expectedHarvestAt: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Seed Rate (kg)"><input type="number" value={f.seedRateKg} onChange={e => setF({...f, seedRateKg: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => setF({...f, notes: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Planting</button><Link href="/wavve-si/modules/agriculture-agribusiness/plantings" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}