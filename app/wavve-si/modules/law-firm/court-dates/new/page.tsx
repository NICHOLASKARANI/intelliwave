'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewCourtDatePage() {
  const router = useRouter()
  const [matters, setMatters] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ matterId: '', kind: 'HEARING', title: '', scheduledAt: '', court: '', judge: '', location: '', notes: '' })
  useEffect(() => { authedFetch('/api/wavve-si/law/matters').then(r => r.json()).then(j => setMatters(j.matters || [])).catch(() => {}) }, [])
  async function save() {
    setError('')
    if (!f.matterId || !f.title.trim() || !f.scheduledAt) { setError('Matter, title, scheduled time required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/law/court-dates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matterId: f.matterId, kind: f.kind, title: f.title.trim(), scheduledAt: new Date(f.scheduledAt).toISOString(), court: f.court.trim() || null, judge: f.judge.trim() || null, location: f.location.trim() || null, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/law-firm/court-dates')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/law-firm/court-dates" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Court Date</h2><p className="text-sm text-neutral-500 mt-1">Schedule a hearing or deadline</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Matter *"><select value={f.matterId} onChange={e => setF({...f, matterId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{matters.map(m => <option key={m.id} value={m.id}>{m.matterNumber} · {m.title}</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Kind"><select value={f.kind} onChange={e => setF({...f, kind: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['HEARING','FILING_DEADLINE','MENTION','JUDGMENT','MEDIATION','OTHER'].map(k => <option key={k}>{k}</option>)}</select></F>
          <F label="Scheduled At *"><input type="datetime-local" value={f.scheduledAt} onChange={e => setF({...f, scheduledAt: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Title *"><input value={f.title} onChange={e => setF({...f, title: e.target.value})} placeholder="e.g. Hearing before Justice X" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <F label="Court"><input value={f.court} onChange={e => setF({...f, court: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Judge"><input value={f.judge} onChange={e => setF({...f, judge: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Location"><input value={f.location} onChange={e => setF({...f, location: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => setF({...f, notes: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Schedule</button><Link href="/wavve-si/modules/law-firm/court-dates" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}