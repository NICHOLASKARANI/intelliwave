'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle, Plus, Trash2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Tier { fromUnit: number; toUnit: number | null; unitPriceKes: number; flatFeeKes: number }

export default function NewPlanPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [code, setCode] = useState(''); const [name, setName] = useState('')
  const [description, setDescription] = useState(''); const [billingModel, setBillingModel] = useState('FLAT')
  const [interval, setInterval_] = useState('MONTHLY'); const [basePriceKes, setBasePriceKes] = useState('')
  const [trialDays, setTrialDays] = useState('14'); const [graceDays, setGraceDays] = useState('3')
  const [tiers, setTiers] = useState<Tier[]>([])

  function addTier() { setTiers([...tiers, { fromUnit: 0, toUnit: null, unitPriceKes: 0, flatFeeKes: 0 }]) }
  function upd(i: number, f: keyof Tier, v: any) { const n = [...tiers]; (n[i] as any)[f] = v; setTiers(n) }
  function rm(i: number) { setTiers(tiers.filter((_, idx) => idx !== i)) }

  async function save() {
    setError('')
    if (!code.trim() || !name.trim()) { setError('Code and name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/recurring-revenue/plans', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim(), name: name.trim(), description: description.trim() || null, billingModel, interval, basePriceKes: basePriceKes ? Number(basePriceKes) : 0, trialDays: Number(trialDays) || 0, graceDays: Number(graceDays) || 3, tiers: billingModel === 'FLAT' ? [] : tiers })
      })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/subscription-recurring-revenue/plans/' + j.plan.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/subscription-recurring-revenue/plans" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Billing Plan</h2><p className="text-sm text-neutral-500 mt-1">Define pricing and interval</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Code *</label><input value={code} onChange={e => setCode(e.target.value)} placeholder="PRO_MONTHLY" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Billing Model</label>
            <select value={billingModel} onChange={e => setBillingModel(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option>FLAT</option><option>TIERED</option><option>USAGE</option><option>HYBRID</option>
            </select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Interval</label>
            <select value={interval} onChange={e => setInterval_(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option>MONTHLY</option><option>QUARTERLY</option><option>ANNUAL</option>
            </select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Base Price (KES)</label><input type="number" step="0.01" value={basePriceKes} onChange={e => setBasePriceKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Trial Days</label><input type="number" value={trialDays} onChange={e => setTrialDays(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Grace Days</label><input type="number" value={graceDays} onChange={e => setGraceDays(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        {billingModel !== 'FLAT' && (
          <div>
            <div className="flex items-center justify-between mb-2"><h3 className="text-sm font-bold">Tiers</h3><button onClick={addTier} className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> Add Tier</button></div>
            {tiers.map((t, i) => (
              <div key={i} className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-2">
                <input type="number" placeholder="From unit" value={t.fromUnit} onChange={e => upd(i, 'fromUnit', Number(e.target.value))} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <input type="number" placeholder="To unit (blank=∞)" value={t.toUnit ?? ''} onChange={e => upd(i, 'toUnit', e.target.value === '' ? null : Number(e.target.value))} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <input type="number" step="0.01" placeholder="Unit price KES" value={t.unitPriceKes} onChange={e => upd(i, 'unitPriceKes', Number(e.target.value))} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <input type="number" step="0.01" placeholder="Flat fee KES" value={t.flatFeeKes} onChange={e => upd(i, 'flatFeeKes', Number(e.target.value))} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <button onClick={() => rm(i)} className="text-red-400 p-2"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Plan</button>
          <Link href="/wavve-si/modules/subscription-recurring-revenue/plans" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}