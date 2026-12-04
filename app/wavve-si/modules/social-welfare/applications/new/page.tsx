'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewApplicationPage() {
  const router = useRouter()
  const [programs, setPrograms] = useState<any[]>([]); const [beneficiaries, setBeneficiaries] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [programId, setProgramId] = useState(''); const [beneficiaryId, setBeneficiaryId] = useState('')
  const [eligibilityScore, setEligibilityScore] = useState(''); const [notes, setNotes] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/social-welfare/programs?status=ACTIVE').then(r => r.json()).then(j => setPrograms(j.programs || [])).catch(() => {})
    authedFetch('/api/wavve-si/social-welfare/beneficiaries?limit=200').then(r => r.json()).then(j => setBeneficiaries(j.beneficiaries || [])).catch(() => {})
  }, [])
  async function save() {
    setError(''); if (!programId || !beneficiaryId) { setError('Program and beneficiary required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/social-welfare/applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ programId, beneficiaryId, eligibilityScore: eligibilityScore ? Number(eligibilityScore) : null, notes: notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/social-welfare/applications')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/social-welfare/applications" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Application</h2><p className="text-sm text-neutral-500 mt-1">Apply for a program</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Program *</label>
          <select value={programId} onChange={e => setProgramId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}</select></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Beneficiary *</label>
          <select value={beneficiaryId} onChange={e => setBeneficiaryId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{beneficiaries.map(b => <option key={b.id} value={b.id}>{b.fullName} ({b.code})</option>)}</select></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Eligibility Score</label><input type="number" step="0.01" value={eligibilityScore} onChange={e => setEligibilityScore(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Notes</label><textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Submit</button>
          <Link href="/wavve-si/modules/social-welfare/applications" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}