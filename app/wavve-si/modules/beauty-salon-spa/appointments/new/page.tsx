'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewAppointmentPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [clients, setClients] = useState<any[]>([])
  const [staff, setStaff] = useState<any[]>([])
  const [services, setServices] = useState<any[]>([])
  const [f, setF] = useState({ clientId: '', staffId: '', serviceId: '', startAt: '', notes: '' })
  const set = (k: string, v: string) => setF(p => ({ ...p, [k]: v }))
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/salon/clients').then(r => r.json()),
      authedFetch('/api/wavve-si/salon/staff').then(r => r.json()),
      authedFetch('/api/wavve-si/salon/services?active=true').then(r => r.json()),
    ]).then(([c, s, sv]) => {
      setClients(c.clients || []); setStaff(s.staff || []); setServices(sv.services || [])
    }).catch(() => {})
  }, [])
  async function save() {
    setError('')
    if (!f.clientId || !f.serviceId || !f.startAt) { setError('Client, service, and start time required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/salon/appointments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId: f.clientId, staffId: f.staffId || null, serviceId: f.serviceId, startAt: new Date(f.startAt).toISOString(), notes: f.notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/beauty-salon-spa/appointments')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/beauty-salon-spa/appointments" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Book Appointment</h2><p className="text-sm text-neutral-500 mt-1">Schedule a client visit</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <Field label="Client *"><select value={f.clientId} onChange={e => set('clientId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name} · {c.phone || c.email || '—'}</option>)}</select></Field>
        <Field label="Service *"><select value={f.serviceId} onChange={e => set('serviceId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{services.map(s => <option key={s.id} value={s.id}>{s.name} · KES {Number(s.priceKes).toFixed(0)} · {s.durationMinutes}m</option>)}</select></Field>
        <Field label="Staff (optional)"><select value={f.staffId} onChange={e => set('staffId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Any —</option>{staff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}</select></Field>
        <Field label="Start Time *"><input type="datetime-local" value={f.startAt} onChange={e => set('startAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></Field>
        <Field label="Notes"><textarea rows={2} value={f.notes} onChange={e => set('notes', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Book</button>
          <Link href="/wavve-si/modules/beauty-salon-spa/appointments" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}