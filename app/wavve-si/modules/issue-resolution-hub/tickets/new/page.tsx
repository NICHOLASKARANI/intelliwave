'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewTicketPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ subject: '', description: '', categoryId: '', moduleSource: '', reporterName: '', reporterEmail: '', reporterPhone: '', assigneeName: '', priority: '' })
  useEffect(() => { authedFetch('/api/wavve-si/issues/categories?active=true').then(r => r.json()).then(j => setCategories(j.categories || [])).catch(() => {}) }, [])
  async function save() {
    setError('')
    if (!f.subject.trim()) { setError('Subject required'); return }
    setSaving(true)
    try {
      const payload: any = { subject: f.subject.trim(), description: f.description.trim() || null, categoryId: f.categoryId || null, moduleSource: f.moduleSource.trim() || null, reporterName: f.reporterName.trim() || null, reporterEmail: f.reporterEmail.trim() || null, reporterPhone: f.reporterPhone.trim() || null, assigneeName: f.assigneeName.trim() || null }
      if (f.priority) payload.priority = f.priority
      const r = await authedFetch('/api/wavve-si/issues/tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/issue-resolution-hub/tickets/' + j.ticket.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/issue-resolution-hub/tickets" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Ticket</h2><p className="text-sm text-neutral-500 mt-1">Log a complaint, incident, request</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Subject *"><input value={f.subject} onChange={e => setF({...f, subject: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Category"><select value={f.categoryId} onChange={e => setF({...f, categoryId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— None —</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name} ({c.defaultSlaHours}h)</option>)}</select></F>
          <F label="Module Source"><input value={f.moduleSource} onChange={e => setF({...f, moduleSource: e.target.value})} placeholder="e.g. pharmacy, factory, salon" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Priority"><select value={f.priority} onChange={e => setF({...f, priority: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Default from category —</option>{['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}</select></F>
          <F label="Assignee"><input value={f.assigneeName} onChange={e => setF({...f, assigneeName: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Reporter"><div className="grid grid-cols-1 md:grid-cols-3 gap-4"><input placeholder="Name" value={f.reporterName} onChange={e => setF({...f, reporterName: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /><input placeholder="Email" type="email" value={f.reporterEmail} onChange={e => setF({...f, reporterEmail: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /><input placeholder="Phone" value={f.reporterPhone} onChange={e => setF({...f, reporterPhone: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div></F>
        <F label="Description"><textarea rows={4} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Ticket</button><Link href="/wavve-si/modules/issue-resolution-hub/tickets" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}