'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle, Plus, Trash2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewPackagePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [services, setServices] = useState<any[]>([])
  const [f, setF] = useState({ name: '', description: '', priceKes: 0, validityDays: 90 })
  const [items, setItems] = useState<{ serviceId: string; quantity: number }[]>([{ serviceId: '', quantity: 1 }])
  useEffect(() => {
    authedFetch('/api/wavve-si/salon/services?active=true').then(r => r.json()).then(j => setServices(j.services || [])).catch(() => {})
  }, [])
  function addItem() { setItems([...items, { serviceId: '', quantity: 1 }]) }
  function removeItem(i: number) { setItems(items.filter((_, idx) => idx !== i)) }
  function updateItem(i: number, field: string, val: any) { const n = [...items]; (n[i] as any)[field] = val; setItems(n) }
  async function save() {
    setError('')
    if (!f.name.trim()) { setError('Name required'); return }
    const validItems = items.filter(i => i.serviceId)
    if (validItems.length === 0) { setError('At least one service required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/salon/packages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.trim(), description: f.description.trim() || null, priceKes: Number(f.priceKes), validityDays: Number(f.validityDays), items: validItems.map(i => ({ serviceId: i.serviceId, quantity: Number(i.quantity) })) }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/beauty-salon-spa/packages')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/beauty-salon-spa/packages" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Create Package</h2><p className="text-sm text-neutral-500 mt-1">Bundle multiple services</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Name *"><input value={f.name} onChange={e => setF({...f, name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Validity Days"><input type="number" value={f.validityDays} onChange={e => setF({...f, validityDays: parseInt(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Price (KES)"><input type="number" value={f.priceKes} onChange={e => setF({...f, priceKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Description"><textarea rows={2} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div>
          <div className="flex items-center justify-between mb-3"><h3 className="text-sm font-bold">Services</h3><button onClick={addItem} className="px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> Add</button></div>
          {items.map((it, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <select value={it.serviceId} onChange={e => updateItem(i, 'serviceId', e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Service —</option>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <input type="number" min={1} value={it.quantity} onChange={e => updateItem(i, 'quantity', parseInt(e.target.value)||1)} className="w-20 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
              <button onClick={() => removeItem(i)} className="p-2 text-red-400 hover:bg-red-900/20 rounded"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button><Link href="/wavve-si/modules/beauty-salon-spa/packages" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}