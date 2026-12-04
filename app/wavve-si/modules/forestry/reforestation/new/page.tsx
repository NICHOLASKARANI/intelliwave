'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewReforestationPage() {
  const router = useRouter()
  const [stands, setStands] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [standId, setStandId] = useState(''); const [activityType, setActivityType] = useState('PLANTING')
  const [species, setSpecies] = useState(''); const [treesPlanted, setTreesPlanted] = useState('')
  const [areaHa, setAreaHa] = useState(''); const [county, setCounty] = useState('')
  const [performedBy, setPerformedBy] = useState(''); const [survivalRatePct, setSurvivalRatePct] = useState(''); const [costKes, setCostKes] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/forestry/stands').then(r => r.json()).then(j => setStands(j.stands || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!activityType) { setError('Activity type required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/forestry/reforestation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ standId: standId || null, activityType, species: species.trim() || null, treesPlanted: treesPlanted ? Number(treesPlanted) : 0, areaHa: areaHa ? Number(areaHa) : null, county: county.trim() || null, performedBy: performedBy.trim() || null, survivalRatePct: survivalRatePct ? Number(survivalRatePct) : null, costKes: costKes ? Number(costKes) : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/forestry/reforestation')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/forestry/reforestation" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Reforestation Activity</h2><p className="text-sm text-neutral-500 mt-1">Planting, thinning, protection</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Stand (optional)</label>
          <select value={standId} onChange={e => setStandId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— None —</option>{stands.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Activity Type *</label>
            <select value={activityType} onChange={e => setActivityType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>PLANTING</option><option>THINNING</option><option>PROTECTION</option><option>MONITORING</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Species</label><input value={species} onChange={e => setSpecies(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Trees Planted</label><input type="number" value={treesPlanted} onChange={e => setTreesPlanted(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Area (ha)</label><input type="number" step="0.01" value={areaHa} onChange={e => setAreaHa(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">County</label><input value={county} onChange={e => setCounty(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Performed By</label><input value={performedBy} onChange={e => setPerformedBy(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Survival %</label><input type="number" step="0.1" value={survivalRatePct} onChange={e => setSurvivalRatePct(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Cost KES</label><input type="number" step="0.01" value={costKes} onChange={e => setCostKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Log</button>
          <Link href="/wavve-si/modules/forestry/reforestation" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}