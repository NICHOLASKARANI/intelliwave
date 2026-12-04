'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewTimeEntryPage() {
  const router = useRouter()
  const [matters, setMatters] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ matterId: '', lawyer: '', activity: '', description: '', minutes: 60, hourlyRateKes: 5000, billable: true, workedAt: '' })
  useEffect(() => { authedFetch('/api/wavve-si/law/matters').then(r => r.json()).then(j => setMatters(j.matters || [])).catch(() => {}) }, [])
  const amount = (Number(f.minutes) / 60) * Number(f.hourlyRateKes)
  async function save() {
    setError('')
    if (!f.matterId || !f.lawyer.trim() || !f.activity.trim() || !f.minutes) { setError('Matter, lawyer, activity, minutes required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/law/time-entries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ matterId: f.matterId, lawyer: f.lawyer.trim(), activity: f.activity.trim(), description: f.description.trim() || null, minutes: Number(f.minutes), hourlyRateKes: Number(f.hourlyRateKes), billable: f.billable, workedAt: f.workedAt ? new Date(f.workedAt).toISOString() : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/law-firm/time-entries')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/law-firm/time-entries" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Time Entry</h2><p className="text-sm text-neutral-500 mt-1">Log billable time</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Matter *"><select value={f.matterId} onChange={e => setF({...f, matterId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{matters.map(m => <option key={m.id} value={m.id}>{m.matterNumber} · {m.title}</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Lawyer *"><input value={f.lawyer} onChange={e => setF({...f, lawyer: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Activity *"><input value={f.activity} onChange={e => setF({...f, activity: e.target.value})} placeholder="e.g. Drafting, Hearing, Research" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Minutes *"><input type="number" value={f.minutes} onChange={e => setF({...f, minutes: parseInt(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Hourly Rate (KES)"><input type="number" value={f.hourlyRateKes} onChange={e => setF({...f, hourlyRateKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Worked At"><input type="date" value={f.workedAt} onChange={e => setF({...f, workedAt: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Billable"><label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><input type="checkbox" checked={f.billable} onChange={e => setF({...f, billable: e.target.checked})} /> Yes, charge this entry</label></F>
        </div>
        <div className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30"><div className="text-xs text-neutral-500">Amount</div><div className="text-2xl font-mono font-bold text-emerald-400">KES {amount.toFixed(2)}</div></div>
        <F label="Description"><textarea rows={2} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Log Entry</button><Link href="/wavve-si/modules/law-firm/time-entries" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}