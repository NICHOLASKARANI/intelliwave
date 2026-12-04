'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewMaintenancePage() {
  const router = useRouter()
  const [properties, setProperties] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ propertyId: '', title: '', description: '', category: 'GENERAL', priority: 'NORMAL', reportedBy: '', notes: '' })

  useEffect(() => { authedFetch('/api/wavve-si/real-estate/properties?status=ACTIVE').then(r => r.json()).then(d => setProperties(d.properties || [])).catch(() => {}) }, [])
  function update(k: keyof typeof f, v: string) { setF({ ...f, [k]: v }) }

  async function save() {
    if (!f.propertyId || !f.title.trim()) { setError('Property and title required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/real-estate/maintenance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/real-estate/maintenance')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/real-estate/maintenance" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Report Maintenance Issue</h2><p className="text-sm text-neutral-500 mt-1">Submit a maintenance request</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <Field label="Property *"><select value={f.propertyId} onChange={e => update('propertyId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="">Select property...</option>{properties.map((p: any) => <option key={p.id} value={p.id}>{p.propertyCode} — {p.title}</option>)}</select></Field>
        <Field label="Title *"><input value={f.title} onChange={e => update('title', e.target.value)} placeholder="e.g., Leaking roof, Broken window" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Category"><select value={f.category} onChange={e => update('category', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">{['GENERAL','PLUMBING','ELECTRICAL','HVAC','STRUCTURAL','APPLIANCE','OTHER'].map(c => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Priority"><select value={f.priority} onChange={e => update('priority', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">{['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Reported By"><input value={f.reportedBy} onChange={e => update('reportedBy', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Description"><textarea value={f.description} onChange={e => update('description', e.target.value)} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Submit Request</button>
          <Link href="/wavve-si/modules/real-estate/maintenance" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}