'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewTreePage() {
  const router = useRouter()
  const [stands, setStands] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [standId, setStandId] = useState(''); const [species, setSpecies] = useState('')
  const [dbhCm, setDbhCm] = useState(''); const [heightM, setHeightM] = useState(''); const [volumeM3, setVolumeM3] = useState('')
  const [treeCount, setTreeCount] = useState('1'); const [healthStatus, setHealthStatus] = useState('HEALTHY')
  useEffect(() => { authedFetch('/api/wavve-si/forestry/stands').then(r => r.json()).then(j => setStands(j.stands || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!standId || !species.trim()) { setError('Stand and species required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/forestry/trees', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ standId, species: species.trim(), dbhCm: dbhCm ? Number(dbhCm) : null, heightM: heightM ? Number(heightM) : null, volumeM3: volumeM3 ? Number(volumeM3) : null, treeCount: Number(treeCount) || 1, healthStatus }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/forestry/trees')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/forestry/trees" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Tree Record</h2><p className="text-sm text-neutral-500 mt-1">Add tree inventory</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Stand *</label>
          <select value={standId} onChange={e => setStandId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{stands.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Species *</label><input value={species} onChange={e => setSpecies(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">DBH (cm)</label><input type="number" step="0.1" value={dbhCm} onChange={e => setDbhCm(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Height (m)</label><input type="number" step="0.1" value={heightM} onChange={e => setHeightM(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Volume (m³)</label><input type="number" step="0.01" value={volumeM3} onChange={e => setVolumeM3(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Tree Count</label><input type="number" value={treeCount} onChange={e => setTreeCount(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Health</label>
            <select value={healthStatus} onChange={e => setHealthStatus(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>HEALTHY</option><option>DISEASED</option><option>DAMAGED</option><option>DEAD</option></select></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/forestry/trees" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}