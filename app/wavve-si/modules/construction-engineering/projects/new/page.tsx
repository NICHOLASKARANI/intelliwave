'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewProjectPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ code: '', name: '', clientName: '', location: '', budgetKes: 0, startDate: '', endDate: '', description: '' })
  async function save() {
    setError('')
    if (!f.code.trim() || !f.name.trim()) { setError('Code and name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/construction/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: f.code.trim(), name: f.name.trim(), clientName: f.clientName.trim() || null, location: f.location.trim() || null, budgetKes: f.budgetKes ? Number(f.budgetKes) : null, startDate: f.startDate ? new Date(f.startDate).toISOString() : null, endDate: f.endDate ? new Date(f.endDate).toISOString() : null, description: f.description.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/construction-engineering/projects')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/construction-engineering/projects" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Project</h2><p className="text-sm text-neutral-500 mt-1">Register a construction project</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Code *"><input value={f.code} onChange={e => setF({...f, code: e.target.value})} placeholder="PRJ-2026-001" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></F>
          <F label="Name *"><input value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Client"><input value={f.clientName} onChange={e => setF({...f, clientName: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Location"><input value={f.location} onChange={e => setF({...f, location: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Budget (KES)"><input type="number" value={f.budgetKes} onChange={e => setF({...f, budgetKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Start Date"><input type="date" value={f.startDate} onChange={e => setF({...f, startDate: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="End Date"><input type="date" value={f.endDate} onChange={e => setF({...f, endDate: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Description"><textarea rows={2} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Project</button><Link href="/wavve-si/modules/construction-engineering/projects" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}