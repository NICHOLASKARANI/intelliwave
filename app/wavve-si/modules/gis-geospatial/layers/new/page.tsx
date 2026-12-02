'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewLayerPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [code, setCode] = useState(''); const [name, setName] = useState(''); const [description, setDescription] = useState('')
  const [geometryType, setGeometryType] = useState('POINT'); const [layerType, setLayerType] = useState('GENERAL')
  async function save() {
    setError(''); if (!code.trim() || !name.trim()) { setError('Code and name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/gis/layers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code.trim(), name: name.trim(), description: description.trim() || null, geometryType, layerType }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/gis-geospatial/layers/' + j.layer.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/gis-geospatial/layers" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Layer</h2><p className="text-sm text-neutral-500 mt-1">Define a geometry layer</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Code *</label><input value={code} onChange={e => setCode(e.target.value)} placeholder="KE_COUNTIES" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Geometry Type</label>
            <select value={geometryType} onChange={e => setGeometryType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>POINT</option><option>LINESTRING</option><option>POLYGON</option><option>MULTIPOINT</option><option>MULTIPOLYGON</option><option>GEOMETRY</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Layer Type</label>
            <select value={layerType} onChange={e => setLayerType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>GENERAL</option><option>ADMIN</option><option>LAND</option><option>DELIVERY</option><option>UTILITY</option><option>ASSET</option></select></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Layer</button>
          <Link href="/wavve-si/modules/gis-geospatial/layers" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}