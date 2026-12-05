'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewCasePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ caseType: 'PERMIT', title: '', description: '', applicantName: '', applicantPhone: '', applicantEmail: '', applicantIdNumber: '', applicantAddress: '', department: '', assignedToName: '', priority: 'NORMAL', slaHours: '', dueAt: '', notes: '' })

  function update(k: keyof typeof f, v: string) { setF({ ...f, [k]: v }) }

  async function save() {
    if (!f.title.trim() || !f.applicantName.trim()) { setError('Title and applicant name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/citizen-services/cases', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/citizen-services/cases')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/citizen-services/cases" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">New Case</h2><p className="text-sm text-neutral-500 mt-1">Register a citizen application</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Case Type"><select value={f.caseType} onChange={e => update('caseType', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">{['PERMIT','LICENCE','APPLICATION','COMPLAINT','INQUIRY'].map(t => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Priority"><select value={f.priority} onChange={e => update('priority', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">{['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}</select></Field>
        </div>
        <Field label="Title *"><input value={f.title} onChange={e => update('title', e.target.value)} placeholder="e.g., Business permit application" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        <Field label="Description"><textarea value={f.description} onChange={e => update('description', e.target.value)} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Applicant Name *"><input value={f.applicantName} onChange={e => update('applicantName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Applicant Phone"><input value={f.applicantPhone} onChange={e => update('applicantPhone', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Applicant Email"><input type="email" value={f.applicantEmail} onChange={e => update('applicantEmail', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Applicant ID Number"><input value={f.applicantIdNumber} onChange={e => update('applicantIdNumber', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Department"><input value={f.department} onChange={e => update('department', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Assign To"><input value={f.assignedToName} onChange={e => update('assignedToName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="SLA Hours"><input type="number" value={f.slaHours} onChange={e => update('slaHours', e.target.value)} placeholder="e.g., 48" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Due At"><input type="datetime-local" value={f.dueAt} onChange={e => update('dueAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Applicant Address"><input value={f.applicantAddress} onChange={e => update('applicantAddress', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        <Field label="Notes"><textarea value={f.notes} onChange={e => update('notes', e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-800 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Case</button>
          <Link href="/wavve-si/modules/citizen-services/cases" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}