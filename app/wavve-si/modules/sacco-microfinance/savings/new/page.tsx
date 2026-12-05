'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewSavingsPage() {
  const router = useRouter()
  const [members, setMembers] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ memberId: '', accountType: 'ORDINARY', interestRatePct: 4, notes: '' })
  useEffect(() => { authedFetch('/api/wavve-si/sacco/members?status=ACTIVE').then(r => r.json()).then(j => setMembers(j.members || [])).catch(() => {}) }, [])
  async function save() {
    setError('')
    if (!f.memberId) { setError('Member required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/sacco/savings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId: f.memberId, accountType: f.accountType, interestRatePct: Number(f.interestRatePct), notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/sacco-microfinance/savings/' + j.account.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/sacco-microfinance/savings" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Savings Account</h2><p className="text-sm text-neutral-500 mt-1">Open account for member</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Member *"><select value={f.memberId} onChange={e => setF({...f, memberId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{members.map(m => <option key={m.id} value={m.id}>{m.memberNumber} · {m.firstName} {m.lastName}</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Account Type"><select value={f.accountType} onChange={e => setF({...f, accountType: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['ORDINARY','FIXED','HOLIDAY','TARGET'].map(t => <option key={t}>{t}</option>)}</select></F>
          <F label="Interest Rate (%)"><input type="number" step="0.01" value={f.interestRatePct} onChange={e => setF({...f, interestRatePct: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => setF({...f, notes: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Account</button><Link href="/wavve-si/modules/sacco-microfinance/savings" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}