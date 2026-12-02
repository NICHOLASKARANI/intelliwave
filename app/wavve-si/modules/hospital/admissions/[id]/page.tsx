'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AdmissionDetailPage({ params }: { params: { id: string } }) {
  const [a, setA] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [summary, setSummary] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/hospital/admissions/' + params.id); if (!res.ok) throw new Error('Not found'); const j = await res.json(); setA(j.admission); setSummary(j.admission.dischargeSummary || '') } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function discharge() {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/hospital/admissions/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'DISCHARGED', dischargeSummary: summary }) }); await load() } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (error || !a) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/hospital/admissions" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/hospital/admissions" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{a.admissionNumber}</h2><p className="text-sm text-neutral-500 mt-1">{a.patientName} · {a.status}</p></div></div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4 space-y-3">
        <Row label="Patient" value={`${a.patientName} (${a.patientNumber})`} />
        <Row label="Ward" value={a.wardName || '—'} />
        <Row label="Doctor" value={a.attendingDoctorName || '—'} />
        <Row label="Admitted" value={new Date(a.admittedAt).toLocaleString('en-GB')} />
        {a.dischargedAt && <Row label="Discharged" value={new Date(a.dischargedAt).toLocaleString('en-GB')} />}
        <Row label="Diagnosis" value={a.diagnosis || '—'} />
        <Row label="Reason" value={a.reason || '—'} />
      </div>

      {a.dischargeSummary && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4"><p className="text-xs uppercase text-neutral-500 mb-2">Discharge Summary</p><p className="text-sm">{a.dischargeSummary}</p></div>}

      {a.status === 'ADMITTED' && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <p className="text-sm font-bold mb-2">Discharge Patient</p>
        <textarea value={summary} onChange={e => setSummary(e.target.value)} rows={3} placeholder="Discharge summary..." className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none mb-3" />
        <button onClick={discharge} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><CheckCircle2 className="w-4 h-4" /> Discharge</button>
      </div>}
    </div>
  )
}

function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}