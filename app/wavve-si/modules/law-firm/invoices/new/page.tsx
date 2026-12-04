'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewInvoicePage() {
  const router = useRouter()
  const [clients, setClients] = useState<any[]>([])
  const [matters, setMatters] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ clientId: '', matterId: '', dueDate: '', subtotalKes: 0, taxKes: 0, notes: '' })
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/law/clients').then(r => r.json()),
      authedFetch('/api/wavve-si/law/matters').then(r => r.json()),
    ]).then(([c, m]) => { setClients(c.clients || []); setMatters(m.matters || []) }).catch(() => {})
  }, [])
  const total = Number(f.subtotalKes) + Number(f.taxKes)
  async function save() {
    setError('')
    if (!f.clientId) { setError('Client required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/law/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId: f.clientId, matterId: f.matterId || null, dueDate: f.dueDate ? new Date(f.dueDate).toISOString() : null, subtotalKes: Number(f.subtotalKes), taxKes: Number(f.taxKes), notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/law-firm/invoices')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/law-firm/invoices" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Invoice</h2><p className="text-sm text-neutral-500 mt-1">Bill a client</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Client *"><select value={f.clientId} onChange={e => setF({...f, clientId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></F>
        <F label="Matter (optional)"><select value={f.matterId} onChange={e => setF({...f, matterId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— None —</option>{matters.map(m => <option key={m.id} value={m.id}>{m.matterNumber} · {m.title}</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <F label="Subtotal (KES)"><input type="number" value={f.subtotalKes} onChange={e => setF({...f, subtotalKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Tax (KES)"><input type="number" value={f.taxKes} onChange={e => setF({...f, taxKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Due Date"><input type="date" value={f.dueDate} onChange={e => setF({...f, dueDate: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <div className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30"><div className="text-xs text-neutral-500">Total</div><div className="text-2xl font-mono font-bold text-emerald-400">KES {total.toFixed(2)}</div></div>
        <F label="Notes"><textarea rows={2} value={f.notes} onChange={e => setF({...f, notes: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Issue Invoice</button><Link href="/wavve-si/modules/law-firm/invoices" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}