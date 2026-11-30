'use client'
import { useEffect, useState } from 'react'
import { Store, Loader2, Save, AlertCircle, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function StorePage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'err'|'ok', text: string } | null>(null)
  const [form, setForm] = useState({ name: '', slug: '', description: '', currency: 'KES', taxPercent: 16, deliveryFee: 0, freeDeliveryAbove: '', paymentMethods: '', isActive: true })

  useEffect(() => {
    (async () => {
      try {
        const res = await authedFetch('/api/wavve-si/ecommerce/store')
        const j = await res.json()
        if (j.store) setForm({
          name: j.store.name || '', slug: j.store.slug || '', description: j.store.description || '',
          currency: j.store.currency || 'KES', taxPercent: Number(j.store.taxPercent) || 0,
          deliveryFee: Number(j.store.deliveryFee) || 0,
          freeDeliveryAbove: j.store.freeDeliveryAbove != null ? String(j.store.freeDeliveryAbove) : '',
          paymentMethods: j.store.paymentMethods || '', isActive: j.store.isActive !== false,
        })
      } catch {} finally { setLoading(false) }
    })()
  }, [])

  async function save() {
    setSaving(true); setMsg(null)
    try {
      const res = await authedFetch('/api/wavve-si/ecommerce/store', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(), slug: form.slug.trim(),
          description: form.description.trim() || null,
          currency: form.currency.trim() || 'KES',
          taxPercent: Number(form.taxPercent) || 0,
          deliveryFee: Number(form.deliveryFee) || 0,
          freeDeliveryAbove: form.freeDeliveryAbove ? Number(form.freeDeliveryAbove) : null,
          paymentMethods: form.paymentMethods.trim() || null,
          isActive: form.isActive,
        }),
      })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Save failed') }
      setMsg({ kind: 'ok', text: 'Store settings saved' })
    } catch (e: any) { setMsg({ kind: 'err', text: e.message }) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2"><Store className="w-5 h-5 text-green-500" /> Storefront Settings</h2>
        <p className="text-sm text-neutral-500 mt-1">Branding, tax, and delivery configuration</p>
      </div>
      {msg && <div className={'mb-4 p-3 rounded-xl text-sm flex items-center gap-2 ' + (msg.kind === 'err' ? 'bg-red-900/20 border border-red-800/40 text-red-400' : 'bg-green-900/20 border border-green-800/40 text-green-400')}>
        {msg.kind === 'err' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />} {msg.text}
      </div>}
      {loading ? <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-green-500" /></div> : (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <F label="Store Name *"><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
            <F label="Slug *"><input value={form.slug} onChange={e => setForm({...form, slug: e.target.value})} placeholder="my-store" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm font-mono" /></F>
            <F label="Currency"><input value={form.currency} onChange={e => setForm({...form, currency: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
            <F label="Tax %"><input type="number" step="0.01" value={form.taxPercent} onChange={e => setForm({...form, taxPercent: Number(e.target.value)})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
            <F label="Delivery Fee"><input type="number" step="0.01" value={form.deliveryFee} onChange={e => setForm({...form, deliveryFee: Number(e.target.value)})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
            <F label="Free Delivery Above"><input type="number" step="0.01" value={form.freeDeliveryAbove} onChange={e => setForm({...form, freeDeliveryAbove: e.target.value})} placeholder="Leave blank for none" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          </div>
          <F label="Description"><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></F>
          <F label="Payment Methods"><input value={form.paymentMethods} onChange={e => setForm({...form, paymentMethods: e.target.value})} placeholder="mpesa, card, cod" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} /> Storefront active</label>
          <div className="pt-4">
            <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Settings
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}