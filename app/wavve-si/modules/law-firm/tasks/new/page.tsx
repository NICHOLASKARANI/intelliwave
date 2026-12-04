'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewTaskPage() {
  const router = useRouter()
  const [matters, setMatters] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ matterId: '', title: '', description: '', assignedTo: '', dueAt: '', priority: 'NORMAL', notes: '' })
  useEffect(() => { authedFetch('/api/wavve-si/law/matters').then(r => r.json()).then(j => setMatters(j.matters || [])).catch(() => {}) }, [])
  async function save() {
    setError('')
    if (!f.matterId || !f.title.trim()) { setError('Matter and title required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/law/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matterId: f.matterId, title: f.title.trim(), description: f.description.trim() || null, assignedTo: f.assignedTo.trim() || null, dueAt: f.dueAt ? new Date(f.dueAt).toISOString() : null, priority: f.priority, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/law-firm/tasks')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/law-firm/tasks" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Task</h2><p className="text-sm text-neutral-500 mt-1">Add a task to a matter</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Matter *"><select value={f.matterId} onChange={e => setF({...f, matterId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{matters.map(m => <option key={m.id} value={m.id}>{m.matterNumber} · {m.title}</option>)}</select></F>
        <F label="Title *"><input value={f.title} onChange={e => setF({...f, title: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <F label="Assigned To"><input value={f.assignedTo} onChange={e => setF({...f, assignedTo: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Due"><input type="date" value={f.dueAt} onChange={e => setF({...f, dueAt: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Priority"><select value={f.priority} onChange={e => setF({...f, priority: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}</select></F>
        </div>
        <F label="Description"><textarea rows={2} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Task</button><Link href="/wavve-si/modules/law-firm/tasks" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}