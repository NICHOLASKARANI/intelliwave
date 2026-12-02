'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Upload, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ImportPage() {
  const [layers, setLayers] = useState<any[]>([])
  const [layerId, setLayerId] = useState(''); const [geojson, setGeojson] = useState('')
  const [saving, setSaving] = useState(false); const [error, setError] = useState(''); const [ok, setOk] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/gis/layers?status=ACTIVE').then(r => r.json()).then(j => setLayers(j.layers || [])).catch(() => {}) }, [])
  async function doImport() {
    setError(''); setOk('')
    if (!layerId) { setError('Select a layer'); return }
    let parsed: any
    try { parsed = JSON.parse(geojson) } catch { setError('Invalid JSON'); return }
    if (parsed.type !== 'FeatureCollection' || !Array.isArray(parsed.features)) { setError('GeoJSON must be FeatureCollection'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/gis/features/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ layerId, geojson: parsed }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json()
      setOk(`Imported ${j.created} features (${j.failed} failed)`)
      setGeojson('')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Upload className="w-5 h-5 text-cyan-500" /> Import GeoJSON</h2><p className="text-sm text-neutral-500 mt-1">Bulk import features from a FeatureCollection</p></div>
        <Link href="/wavve-si/modules/gis-geospatial/layers" className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">View Layers</Link>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      {ok && <div className="mb-4 p-3 rounded-xl bg-emerald-900/20 border border-emerald-800/40 text-emerald-400 text-sm">{ok}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Layer</label>
          <select value={layerId} onChange={e => setLayerId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select layer —</option>{layers.map(l => <option key={l.id} value={l.id}>{l.name} ({l.code})</option>)}</select></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">GeoJSON FeatureCollection</label>
          <textarea value={geojson} onChange={e => setGeojson(e.target.value)} rows={14} placeholder='{"type":"FeatureCollection","features":[...]}' className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono resize-none" /></div>
        <button onClick={doImport} disabled={saving || !geojson} className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Import</button>
      </div>
    </div>
  )
}