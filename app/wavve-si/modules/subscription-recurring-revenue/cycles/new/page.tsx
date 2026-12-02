'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewCyclePage() {
  const router = useRouter()
  const [plans, setPlans] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [planId, setPlanId] = useState(''); const [customerId, setCustomerId] = useState('')
  const [periodStart, setPeriodStart] = useState(new Date().toISOString().slice(0,10))
  const [periodEnd, setPeriodEnd] = useState(new Date(Date.now() + 30*864e5).toISOString().slice(0,10))
  const [quantity, setQuantity] = useState('1')
  useEffect(() => { authedFetch('/api/wavve-si/recurring-revenue/plans?status=ACTIVE').then(r => r.json()).then(j => setPlans(j.plans || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!planId) { setError('Plan required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/recurring-revenue/cycles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ planId, customerId: customerId.trim() || null, periodStart, periodEnd, quantity: Number(quantity) || 1 }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/subscription-recurring-revenue/cycles')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/subscription-recurring-revenue/cycles" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Subscription</h2><p className="text-sm text-neutral-500 mt-1">Subscribe a customer to a plan</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Plan *</label>
          <select value={planId} onChange={e => setPlanId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{plans.map(p => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}</select></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Customer ID (optional)</label><input value={customerId} onChange={e => setCustomerId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Period Start</label><input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Period End</label><input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Quantity</label><input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/subscription-recurring-revenue/cycles" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}