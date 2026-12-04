'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewLeasePage() {
  const router = useRouter()
  const [properties, setProperties] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ propertyId: '', tenantName: '', tenantPhone: '', tenantEmail: '', tenantIdNumber: '', monthlyRent: '', depositAmount: '', startDate: '', endDate: '', paymentDayOfMonth: 1, notes: '' })

  useEffect(() => { authedFetch('/api/wavve-si/real-estate/properties?status=ACTIVE').then(r => r.json()).then(d => setProperties(d.properties || [])).catch(() => {}) }, [])
  function update(k: keyof typeof f, v: any) { setF({ ...f, [k]: v }) }

  async function save() {
    if (!f.propertyId || !f.tenantName || !f.monthlyRent || !f.startDate) { setError('Property, tenant, rent and start date required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/real-estate/leases', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, monthlyRent: parseFloat(f.monthlyRent), depositAmount: f.depositAmount ? parseFloat(f.depositAmount) : null }) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/real-estate/leases')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/real-estate/leases" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Lease</h2><p className="text-sm text-neutral-500 mt-1">Create tenant lease agreement</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <Field label="Property *"><select value={f.propertyId} onChange={e => update('propertyId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="">Select property...</option>{properties.map((p: any) => <option key={p.id} value={p.id}>{p.propertyCode} — {p.title}</option>)}</select></Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Tenant Name *"><input value={f.tenantName} onChange={e => update('tenantName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Tenant Phone"><input value={f.tenantPhone} onChange={e => update('tenantPhone', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Tenant Email"><input type="email" value={f.tenantEmail} onChange={e => update('tenantEmail', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Tenant ID Number"><input value={f.tenantIdNumber} onChange={e => update('tenantIdNumber', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Monthly Rent (KES) *"><input type="number" value={f.monthlyRent} onChange={e => update('monthlyRent', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Deposit Amount"><input type="number" value={f.depositAmount} onChange={e => update('depositAmount', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Start Date *"><input type="date" value={f.startDate} onChange={e => update('startDate', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="End Date"><input type="date" value={f.endDate} onChange={e => update('endDate', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Payment Day of Month"><input type="number" min={1} max={28} value={f.paymentDayOfMonth} onChange={e => update('paymentDayOfMonth', parseInt(e.target.value) || 1)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Notes"><textarea value={f.notes} onChange={e => update('notes', e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Lease</button>
          <Link href="/wavve-si/modules/real-estate/leases" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}