'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewMachinePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ name: '', code: '', type: 'GENERAL', location: '', manufacturer: '', model: '', serialNumber: '', installedAt: '', nextMaintenanceAt: '' })
  const set = (k: string, v: string) => setF(p => ({ ...p, [k]: v }))
  async function save() {
    setError('')
    if (!f.name.trim() || !f.code.trim()) { setError('Name and Code required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/factory/machines', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), code: f.code.trim(), type: f.type, location: f.location.trim() || null, manufacturer: f.manufacturer.trim() || null, model: f.model.trim() || null, serialNumber: f.serialNumber.trim() || null, installedAt: f.installedAt ? new Date(f.installedAt).toISOString() : null, nextMaintenanceAt: f.nextMaintenanceAt ? new Date(f.nextMaintenanceAt).toISOString() : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/factory/machines')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/factory/machines" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Register Machine</h2><p className="text-sm text-neutral-500 mt-1">Add equipment to the factory fleet</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Name *"><input value={f.name} onChange={e => set('name', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Code *"><input value={f.code} onChange={e => set('code', e.target.value)} placeholder="CNC-01" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Type"><select value={f.type} onChange={e => set('type', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['GENERAL','CNC','PRESS','CONVEYOR','ROBOT','OVEN','PACKAGING','COMPRESSOR'].map(t => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Location"><input value={f.location} onChange={e => set('location', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Manufacturer"><input value={f.manufacturer} onChange={e => set('manufacturer', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Model"><input value={f.model} onChange={e => set('model', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Serial Number"><input value={f.serialNumber} onChange={e => set('serialNumber', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Installed At"><input type="date" value={f.installedAt} onChange={e => set('installedAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
          <Field label="Next Maintenance"><input type="date" value={f.nextMaintenanceAt} onChange={e => set('nextMaintenanceAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Machine</button>
          <Link href="/wavve-si/modules/factory/machines" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}