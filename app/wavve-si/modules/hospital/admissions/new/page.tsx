'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewAdmissionPage() {
  const router = useRouter()
  const sp = useSearchParams()
  const [patients, setPatients] = useState<any[]>([])
  const [wards, setWards] = useState<any[]>([])
  const [beds, setBeds] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ patientId: sp.get('patientId') || '', wardId: '', bedId: '', attendingDoctorName: '', reason: '', diagnosis: '', notes: '' })

  useEffect(() => {
    authedFetch('/api/wavve-si/hospital/patients').then(r => r.json()).then(d => setPatients(d.patients || [])).catch(() => {})
    authedFetch('/api/wavve-si/hospital/wards').then(r => r.json()).then(d => setWards(d.wards || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (f.wardId) {
      authedFetch('/api/wavve-si/hospital/beds?wardId=' + f.wardId).then(r => r.json()).then(d => setBeds((d.beds || []).filter((b: any) => b.status === 'AVAILABLE'))).catch(() => {})
    } else { setBeds([]) }
  }, [f.wardId])

  function update(k: keyof typeof f, v: string) { setF({ ...f, [k]: v }) }

  async function save() {
    setError('')
    if (!f.patientId) { setError('Patient required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/hospital/admissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/hospital/admissions')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/hospital/admissions" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Admit Patient</h2><p className="text-sm text-neutral-500 mt-1">Assign patient to ward and bed</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <Field label="Patient *"><select value={f.patientId} onChange={e => update('patientId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="">Select patient...</option>{patients.map((p: any) => <option key={p.id} value={p.id}>{p.fullName} ({p.patientNumber})</option>)}</select></Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Ward"><select value={f.wardId} onChange={e => update('wardId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="">—</option>{wards.map((w: any) => <option key={w.id} value={w.id}>{w.wardName}</option>)}</select></Field>
          <Field label="Bed (available only)"><select value={f.bedId} onChange={e => update('bedId', e.target.value)} disabled={!f.wardId} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm disabled:opacity-50"><option value="">—</option>{beds.map((b: any) => <option key={b.id} value={b.id}>{b.bedNumber} ({b.bedType})</option>)}</select></Field>
          <Field label="Attending Doctor"><input value={f.attendingDoctorName} onChange={e => update('attendingDoctorName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Reason"><input value={f.reason} onChange={e => update('reason', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Diagnosis"><input value={f.diagnosis} onChange={e => update('diagnosis', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        <Field label="Notes"><textarea value={f.notes} onChange={e => update('notes', e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Admit Patient</button>
          <Link href="/wavve-si/modules/hospital/admissions" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}