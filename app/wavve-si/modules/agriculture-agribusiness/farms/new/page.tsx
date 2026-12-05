'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewFarmPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ name: '', code: '', location: '', county: '', sizeAcres: 0, ownerName: '', ownerPhone: '', notes: '' })
  async function save() {
    setError('')
    if (!f.name.trim() || !f.code.trim()) { setError('Name and code required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/agri/farms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), code: f.code.trim(), location: f.location.trim() || null, county: f.county.trim() || null, sizeAcres: f.sizeAcres ? Number(f.sizeAcres) : null, ownerName: f.ownerName.trim() || null, ownerPhone: f.ownerPhone.trim() || null, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/agriculture-agribusiness/farms')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/agriculture-agribusiness/farms" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Farm</h2><p className="text-sm text-neutral-500 mt-1">Register a farm</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Name *"><input value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Code *"><input value={f.code} onChange={e => setF({...f, code: e.target.value})} placeholder="FRM-001" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></F>
          <F label="Location"><input value={f.location} onChange={e => setF({...f, location: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="County"><input value={f.county} onChange={e => setF({...f, county: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Size (acres)"><input type="number" value={f.sizeAcres} onChange={e => setF({...f, sizeAcres: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Owner Name"><input value={f.ownerName} onChange={e => setF({...f, ownerName: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Owner Phone"><input value={f.ownerPhone} onChange={e => setF({...f, ownerPhone: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => setF({...f, notes: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Farm</button><Link href="/wavve-si/modules/agriculture-agribusiness/farms" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}