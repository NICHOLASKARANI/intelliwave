'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewBoqPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ projectId: '', itemCode: '', description: '', category: 'MATERIAL', unit: 'unit', quantity: 0, rateKes: 0, notes: '' })
  useEffect(() => { authedFetch('/api/wavve-si/construction/projects').then(r => r.json()).then(j => setProjects(j.projects || [])).catch(() => {}) }, [])
  const total = Number(f.quantity) * Number(f.rateKes)
  async function save() {
    setError('')
    if (!f.projectId || !f.description.trim()) { setError('Project and description required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/construction/boq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: f.projectId, itemCode: f.itemCode.trim() || null, description: f.description.trim(), category: f.category, unit: f.unit, quantity: Number(f.quantity), rateKes: Number(f.rateKes), notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/construction-engineering/boq')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/construction-engineering/boq" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New BOQ Item</h2><p className="text-sm text-neutral-500 mt-1">Add a line item</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Project *"><select value={f.projectId} onChange={e => setF({...f, projectId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{projects.map(p => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Item Code"><input value={f.itemCode} onChange={e => setF({...f, itemCode: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></F>
          <F label="Category"><select value={f.category} onChange={e => setF({...f, category: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['MATERIAL','LABOR','EQUIPMENT','SUBCONTRACT','OTHER'].map(c => <option key={c}>{c}</option>)}</select></F>
          <F label="Unit"><input value={f.unit} onChange={e => setF({...f, unit: e.target.value})} placeholder="m3, m2, kg, unit" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Quantity"><input type="number" step="0.001" value={f.quantity} onChange={e => setF({...f, quantity: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Rate (KES)"><input type="number" step="0.01" value={f.rateKes} onChange={e => setF({...f, rateKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Total (auto)"><div className="px-4 py-2.5 rounded-xl bg-emerald-900/10 text-emerald-400 font-mono text-sm">KES {total.toFixed(2)}</div></F>
        </div>
        <F label="Description *"><textarea rows={2} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button><Link href="/wavve-si/modules/construction-engineering/boq" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}