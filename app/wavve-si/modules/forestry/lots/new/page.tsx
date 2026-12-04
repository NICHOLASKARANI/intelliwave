'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewLotPage() {
  const router = useRouter()
  const [stands, setStands] = useState<any[]>([]); const [permits, setPermits] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [standId, setStandId] = useState(''); const [permitId, setPermitId] = useState('')
  const [species, setSpecies] = useState(''); const [volumeM3, setVolumeM3] = useState('')
  const [gradeQuality, setGradeQuality] = useState('A'); const [priceKesPerM3, setPriceKesPerM3] = useState('')
  const [storageLocation, setStorageLocation] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/forestry/stands').then(r => r.json()).then(j => setStands(j.stands || [])).catch(() => {})
    authedFetch('/api/wavve-si/forestry/permits?status=ACTIVE').then(r => r.json()).then(j => setPermits(j.permits || [])).catch(() => {})
  }, [])
  async function save() {
    setError(''); if (!standId || !volumeM3) { setError('Stand and volume required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/forestry/lots', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ standId, permitId: permitId || null, species: species.trim() || null, volumeM3: Number(volumeM3), gradeQuality, priceKesPerM3: priceKesPerM3 ? Number(priceKesPerM3) : null, storageLocation: storageLocation.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/forestry/lots')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/forestry/lots" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Timber Lot</h2><p className="text-sm text-neutral-500 mt-1">Harvested wood</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Stand *</label>
          <select value={standId} onChange={e => setStandId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{stands.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Permit (optional)</label>
          <select value={permitId} onChange={e => setPermitId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— None —</option>{permits.map(p => <option key={p.id} value={p.id}>{p.permitNo}</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Species</label><input value={species} onChange={e => setSpecies(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Volume m³ *</label><input type="number" step="0.01" value={volumeM3} onChange={e => setVolumeM3(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Grade</label>
            <select value={gradeQuality} onChange={e => setGradeQuality(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>A</option><option>B</option><option>C</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Price KES/m³</label><input type="number" step="0.01" value={priceKesPerM3} onChange={e => setPriceKesPerM3(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div className="md:col-span-2"><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Storage Location</label><input value={storageLocation} onChange={e => setStorageLocation(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/forestry/lots" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}