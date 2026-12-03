'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewLoanPage() {
  const router = useRouter()
  const sp = useSearchParams()
  const [books, setBooks] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ bookId: sp.get('bookId') || '', memberName: '', memberPhone: '', dueAt: '', notes: '' })

  useEffect(() => {
    authedFetch('/api/wavve-si/library/books?status=ACTIVE').then(r => r.json()).then(d => setBooks((d.books || []).filter((b: any) => b.availableCopies > 0))).catch(() => {})
    // Default due date = 14 days from now
    const d = new Date(); d.setDate(d.getDate() + 14)
    setF(prev => ({ ...prev, dueAt: d.toISOString().slice(0, 10) }))
  }, [])

  function update(k: keyof typeof f, v: string) { setF({ ...f, [k]: v }) }

  async function save() {
    if (!f.bookId || !f.memberName || !f.dueAt) { setError('Book, member, and due date required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/library/loans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/library/loans')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/library/loans" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Issue Loan</h2><p className="text-sm text-neutral-500 mt-1">Check out a book</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
        <Field label="Book *"><select value={f.bookId} onChange={e => update('bookId', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option value="">Select book...</option>{books.map((b: any) => <option key={b.id} value={b.id}>{b.title} ({b.availableCopies} available)</option>)}</select></Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Member Name *"><input value={f.memberName} onChange={e => update('memberName', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Member Phone"><input value={f.memberPhone} onChange={e => update('memberPhone', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Due Date *"><input type="date" value={f.dueAt} onChange={e => update('dueAt', e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        <Field label="Notes"><textarea value={f.notes} onChange={e => update('notes', e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Issue Loan</button>
          <Link href="/wavve-si/modules/library/loans" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}