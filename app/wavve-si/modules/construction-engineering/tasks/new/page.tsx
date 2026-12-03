'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewTaskPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<any[]>([])
  const [subs, setSubs] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ projectId: '', title: '', description: '', subcontractorId: '', startDate: '', endDate: '', priority: 'NORMAL', notes: '' })
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/construction/projects').then(r => r.json()),
      authedFetch('/api/wavve-si/construction/subcontractors').then(r => r.json()),
    ]).then(([p, s]) => { setProjects(p.projects || []); setSubs(s.subcontractors || []) }).catch(() => {})
  }, [])
  async function save() {
    setError('')
    if (!f.projectId || !f.title.trim()) { setError('Project and title required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/construction/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: f.projectId, title: f.title.trim(), description: f.description.trim() || null, subcontractorId: f.subcontractorId || null, startDate: f.startDate ? new Date(f.startDate).toISOString() : null, endDate: f.endDate ? new Date(f.endDate).toISOString() : null, priority: f.priority, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/construction-engineering/tasks')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/construction-engineering/tasks" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Task</h2><p className="text-sm text-neutral-500 mt-1">Add a task to a project</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Project *"><select value={f.projectId} onChange={e => setF({...f, projectId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{projects.map(p => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}</select></F>
        <F label="Title *"><input value={f.title} onChange={e => setF({...f, title: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        <F label="Subcontractor"><select value={f.subcontractorId} onChange={e => setF({...f, subcontractorId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— None —</option>{subs.map(s => <option key={s.id} value={s.id}>{s.name} ({s.trade})</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Start"><input type="date" value={f.startDate} onChange={e => setF({...f, startDate: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="End"><input type="date" value={f.endDate} onChange={e => setF({...f, endDate: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Priority"><select value={f.priority} onChange={e => setF({...f, priority: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}</select></F>
        </div>
        <F label="Description"><textarea rows={2} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button><Link href="/wavve-si/modules/construction-engineering/tasks" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}