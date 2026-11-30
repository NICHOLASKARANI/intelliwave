'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewPlanPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ name: '', code: '', description: '', speedMbps: '', dataCapGb: '', price: '', billingCycle: 'MONTHLY' })
  async function save() {
    setError('')
    if (!f.name.trim() || !f.speedMbps || !f.price) { setError('Name, speed, price required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/isp/plans', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, speedMbps: Number(f.speedMbps), dataCapGb: f.dataCapGb ? Number(f.dataCapGb) : null, price: Number(f.price) }),
      })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/telecommunications-isp/plans')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/telecommunications-isp/plans" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Add Plan</h2><p className="text-sm text-neutral-500 mt-1">Create a new internet service package</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Name *"><input value={f.name} onChange={e=>setF({...f, name:e.target.value})} placeholder="e.g., Home 5Mbps" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          <F label="Code"><input value={f.code} onChange={e=>setF({...f, code:e.target.value})} placeholder="HOME5" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm font-mono" /></F>
          <F label="Speed (Mbps) *"><input type="number" value={f.speedMbps} onChange={e=>setF({...f, speedMbps:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          <F label="Data Cap (GB)"><input type="number" value={f.dataCapGb} onChange={e=>setF({...f, dataCapGb:e.target.value})} placeholder="Blank = unlimited" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          <F label="Price (KES) *"><input type="number" step="0.01" value={f.price} onChange={e=>setF({...f, price:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          <F label="Billing Cycle"><select value={f.billingCycle} onChange={e=>setF({...f, billingCycle:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="MONTHLY">Monthly</option><option value="QUARTERLY">Quarterly</option><option value="ANNUAL">Annual</option></select></F>
        </div>
        <F label="Description"><textarea value={f.description} onChange={e=>setF({...f, description:e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Plan
          </button>
          <Link href="/wavve-si/modules/telecommunications-isp/plans" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}