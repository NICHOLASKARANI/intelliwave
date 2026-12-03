'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewInspectionPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<any[]>([])
  const [sites, setSites] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ projectId: '', siteId: '', title: '', type: 'ROUTINE', inspectedBy: '', result: 'PENDING', findings: '' })
  useEffect(() => { authedFetch('/api/wavve-si/construction/projects').then(r => r.json()).then(j => setProjects(j.projects || [])).catch(() => {}) }, [])
  useEffect(() => {
    if (f.projectId) authedFetch('/api/wavve-si/construction/sites?projectId=' + f.projectId).then(r => r.json()).then(j => setSites(j.sites || [])).catch(() => {})
    else setSites([])
  }, [f.projectId])
  async function save() {
    setError('')
    if (!f.projectId || !f.title.trim()) { setError('Project and title required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/construction/inspections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: f.projectId, siteId: f.siteId || null, title: f.title.trim(), type: f.type, inspectedBy: f.inspectedBy.trim() || null, result: f.result, findings: f.findings.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/construction-engineering/inspections')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/construction-engineering/inspections" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Inspection</h2><p className="text-sm text-neutral-500 mt-1">Log a site inspection</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Project *"><select value={f.projectId} onChange={e => setF({...f, projectId: e.target.value, siteId: ''})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{projects.map(p => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}</select></F>
        <F label="Site"><select value={f.siteId} onChange={e => setF({...f, siteId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" disabled={!f.projectId}><option value="">— None —</option>{sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></F>
        <F label="Title *"><input value={f.title} onChange={e => setF({...f, title: e.target.value})} placeholder="Foundation quality check" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <F label="Type"><select value={f.type} onChange={e => setF({...f, type: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['ROUTINE','SAFETY','QUALITY','HANDOVER','REGULATORY'].map(t => <option key={t}>{t}</option>)}</select></F>
          <F label="Result"><select value={f.result} onChange={e => setF({...f, result: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['PENDING','PASSED','FAILED','CONDITIONAL'].map(r => <option key={r}>{r}</option>)}</select></F>
          <F label="Inspected By"><input value={f.inspectedBy} onChange={e => setF({...f, inspectedBy: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Findings"><textarea rows={3} value={f.findings} onChange={e => setF({...f, findings: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-yellow-600 hover:bg-yellow-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Log Inspection</button><Link href="/wavve-si/modules/construction-engineering/inspections" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}