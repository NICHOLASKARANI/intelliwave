'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, ShieldCheck, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewPolicyPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [policyNumber, setPolicyNumber] = useState('')
  const [insurerName, setInsurerName] = useState('')
  const [patientName, setPatientName] = useState('')
  const [memberNumber, setMemberNumber] = useState('')
  const [coveragePercent, setCoveragePercent] = useState(80)
  const [validFrom, setValidFrom] = useState('')
  const [validTo, setValidTo] = useState('')
  const [notes, setNotes] = useState('')

  async function save() {
    setError('')
    if (!policyNumber.trim() || !insurerName.trim() || !patientName.trim()) {
      setError('Policy number, insurer name, and patient name are required'); return
    }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/pharmacy/insurance/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policyNumber: policyNumber.trim(),
          insurerName: insurerName.trim(),
          patientName: patientName.trim(),
          memberNumber: memberNumber.trim() || null,
          coveragePercent: Number(coveragePercent),
          validFrom: validFrom || null,
          validTo: validTo || null,
          notes: notes.trim() || null,
        }),
      })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/pharmacy/insurance')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/pharmacy/insurance" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-purple-500" /> Register Insurance Policy</h2>
          <p className="text-sm text-neutral-500 mt-1">Link a patient to their medical insurance</p>
        </div>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Policy Number *">
            <input value={policyNumber} onChange={e => setPolicyNumber(e.target.value)} placeholder="e.g., POL-2026-001234" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
          </Field>
          <Field label="Insurer Name *">
            <input value={insurerName} onChange={e => setInsurerName(e.target.value)} placeholder="e.g., Jubilee Health, AAR, NHIF" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
          </Field>
          <Field label="Patient Name *">
            <input value={patientName} onChange={e => setPatientName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
          </Field>
          <Field label="Member Number">
            <input value={memberNumber} onChange={e => setMemberNumber(e.target.value)} placeholder="Insurance member ID" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
          </Field>
          <Field label="Coverage %">
            <input type="number" min={0} max={100} value={coveragePercent} onChange={e => setCoveragePercent(parseInt(e.target.value) || 0)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
          </Field>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Valid From">
            <input type="date" value={validFrom} onChange={e => setValidFrom(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
          </Field>
          <Field label="Valid To">
            <input type="date" value={validTo} onChange={e => setValidTo(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
          </Field>
        </div>

        <Field label="Notes">
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Any special conditions or co-payment notes" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" />
        </Field>

        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Register Policy
          </button>
          <Link href="/wavve-si/modules/pharmacy/insurance" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}