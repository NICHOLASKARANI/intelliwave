'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewMatterPage() {
  const router = useRouter()
  const [clients, setClients] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ clientId: '', title: '', matterType: 'LITIGATION', description: '', court: '', opposingParty: '', priority: 'NORMAL', leadLawyer: '', feeStructure: 'HOURLY', retainerKes: 0 })
  useEffect(() => { authedFetch('/api/wavve-si/law/clients').then(r => r.json()).then(j => setClients(j.clients || [])).catch(() => {}) }, [])
  async function save() {
    setError('')
    if (!f.clientId || !f.title.trim()) { setError('Client and title required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/law/matters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId: f.clientId, title: f.title.trim(), matterType: f.matterType, description: f.description.trim() || null, court: f.court.trim() || null, opposingParty: f.opposingParty.trim() || null, priority: f.priority, leadLawyer: f.leadLawyer.trim() || null, feeStructure: f.feeStructure, retainerKes: f.retainerKes ? Number(f.retainerKes) : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/law-firm/matters')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/law-firm/matters" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Matter</h2><p className="text-sm text-neutral-500 mt-1">Open a new case/matter</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Client *"><select value={f.clientId} onChange={e => setF({...f, clientId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></F>
        <F label="Title *"><input value={f.title} onChange={e => setF({...f, title: e.target.value})} placeholder="e.g. Mwangi v. Acme Ltd" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Type"><select value={f.matterType} onChange={e => setF({...f, matterType: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['LITIGATION','CORPORATE','CONVEYANCING','FAMILY','CRIMINAL','EMPLOYMENT','IP','TAX','OTHER'].map(t => <option key={t}>{t}</option>)}</select></F>
          <F label="Priority"><select value={f.priority} onChange={e => setF({...f, priority: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}</select></F>
          <F label="Court"><input value={f.court} onChange={e => setF({...f, court: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Opposing Party"><input value={f.opposingParty} onChange={e => setF({...f, opposingParty: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Lead Lawyer"><input value={f.leadLawyer} onChange={e => setF({...f, leadLawyer: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Fee Structure"><select value={f.feeStructure} onChange={e => setF({...f, feeStructure: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['HOURLY','FLAT','CONTINGENCY','RETAINER'].map(t => <option key={t}>{t}</option>)}</select></F>
          <F label="Retainer (KES)"><input type="number" value={f.retainerKes} onChange={e => setF({...f, retainerKes: parseFloat(e.target.value)||0})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <F label="Description"><textarea rows={3} value={f.description} onChange={e => setF({...f, description: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Open Matter</button><Link href="/wavve-si/modules/law-firm/matters" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}