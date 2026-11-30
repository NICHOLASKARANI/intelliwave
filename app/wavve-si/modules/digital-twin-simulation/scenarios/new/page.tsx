'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewScenarioPage() {
  const router = useRouter()
  const [twins, setTwins] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [twinId, setTwinId] = useState(''); const [name, setName] = useState('')
  const [description, setDescription] = useState(''); const [costDeltaKes, setCostDeltaKes] = useState('')
  const [changesJson, setChangesJson] = useState('[{"sensorId":"SENSOR_ID","multiplier":1.2}]')

  useEffect(() => {
    authedFetch('/api/wavve-si/digital-twin/twins').then(r => r.json()).then(j => setTwins(j.twins || [])).catch(() => {})
  }, [])

  async function save() {
    setError('')
    if (!twinId || !name.trim()) { setError('Twin and name required'); return }
    let changes: any[] = []
    try { changes = JSON.parse(changesJson) } catch { setError('Invalid JSON in changes'); return }
    if (!Array.isArray(changes)) { setError('Changes must be a JSON array'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/digital-twin/scenarios', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ twinId, name: name.trim(), description: description.trim() || null, changes, costDeltaKes: costDeltaKes ? Number(costDeltaKes) : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/digital-twin-simulation/scenarios')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/digital-twin-simulation/scenarios" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Scenario</h2><p className="text-sm text-neutral-500 mt-1">Define what-if parameters on a twin</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Twin *</label>
          <select value={twinId} onChange={e => setTwinId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{twins.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Cost Δ (KES)</label><input type="number" step="0.01" value={costDeltaKes} onChange={e => setCostDeltaKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Changes JSON (array of {"{sensorId, multiplier | offset | absolute}"})</label>
          <textarea value={changesJson} onChange={e => setChangesJson(e.target.value)} rows={4} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Scenario</button>
          <Link href="/wavve-si/modules/digital-twin-simulation/scenarios" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}