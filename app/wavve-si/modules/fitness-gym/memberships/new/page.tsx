'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewMembershipPage() {
  const router = useRouter()
  const [members, setMembers] = useState<any[]>([])
  const [plans, setPlans] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ memberId: '', planId: '', paymentStatus: 'PENDING', notes: '' })
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/gym/members?status=ACTIVE').then(r => r.json()),
      authedFetch('/api/wavve-si/gym/plans?active=true').then(r => r.json()),
    ]).then(([m, p]) => { setMembers(m.members || []); setPlans(p.plans || []) }).catch(() => {})
  }, [])
  async function save() {
    setError('')
    if (!f.memberId || !f.planId) { setError('Member and plan required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/gym/memberships', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId: f.memberId, planId: f.planId, paymentStatus: f.paymentStatus, notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/fitness-gym/memberships')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/fitness-gym/memberships" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Membership</h2><p className="text-sm text-neutral-500 mt-1">Assign a plan to a member</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Member *"><select value={f.memberId} onChange={e => setF({...f, memberId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{members.map(m => <option key={m.id} value={m.id}>{m.name} · {m.phone || m.email || '—'}</option>)}</select></F>
        <F label="Plan *"><select value={f.planId} onChange={e => setF({...f, planId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{plans.map(p => <option key={p.id} value={p.id}>{p.name} · KES {Number(p.priceKes).toFixed(0)} · {p.durationDays}d</option>)}</select></F>
        <F label="Payment Status"><select value={f.paymentStatus} onChange={e => setF({...f, paymentStatus: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['PENDING','PAID','REFUNDED'].map(s => <option key={s}>{s}</option>)}</select></F>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => setF({...f, notes: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button><Link href="/wavve-si/modules/fitness-gym/memberships" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}