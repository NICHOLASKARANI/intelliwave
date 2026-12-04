'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewExamPage() {
  const router = useRouter()
  const [classes, setClasses] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ examName: '', examType: 'TERMLY', classId: '', term: '', year: '', startDate: '', endDate: '', notes: '' })

  useEffect(() => { authedFetch('/api/wavve-si/school/classes').then(r => r.json()).then(d => setClasses(d.classes || [])).catch(() => {}) }, [])
  function update(k: keyof typeof f, v: string) { setF({ ...f, [k]: v }) }

  async function save() {
    if (!f.examName.trim()) { setError('Exam name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/school/exams', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, year: f.year ? parseInt(f.year) : null }) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/school/exams')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/school/exams" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Schedule Exam</h2><p className="text-sm text-neutral-500 mt-1">Create a new exam</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <Field label="Exam Name *"><input value={f.examName} onChange={e => update('examName', e.target.value)} placeholder="e.g., End of Term 1" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Type"><select value={f.examType} onChange={e => update('examType', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">{['TERMLY','MID_TERM','CAT','MOCK','FINAL'].map(t => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Class"><select value={f.classId} onChange={e => update('classId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="">—</option>{classes.map((c: any) => <option key={c.id} value={c.id}>{c.className}</option>)}</select></Field>
          <Field label="Term"><input value={f.term} onChange={e => update('term', e.target.value)} placeholder="Term 1" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Year"><input type="number" value={f.year} onChange={e => update('year', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Start Date"><input type="date" value={f.startDate} onChange={e => update('startDate', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="End Date"><input type="date" value={f.endDate} onChange={e => update('endDate', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Notes"><textarea value={f.notes} onChange={e => update('notes', e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Exam</button>
          <Link href="/wavve-si/modules/school/exams" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}