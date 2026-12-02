'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const FLOW: Record<string, {next: string; label: string; color: string}[]> = {
  SCHEDULED: [{next: 'CHECKED_IN', label: 'Check In', color: 'bg-amber-600 hover:bg-amber-700'}, {next: 'NO_SHOW', label: 'No Show', color: 'bg-orange-600 hover:bg-orange-700'}, {next: 'CANCELLED', label: 'Cancel', color: 'bg-red-600 hover:bg-red-700'}],
  CHECKED_IN: [{next: 'COMPLETED', label: 'Complete', color: 'bg-green-600 hover:bg-green-700'}],
}

export default function AppointmentDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [a, setA] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const res = await authedFetch('/api/wavve-si/hospital/appointments/' + params.id)
      if (!res.ok) throw new Error('Not found')
      const j = await res.json(); setA(j.appointment)
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus(s: string) {
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/hospital/appointments/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: s }) })
      if (!res.ok) throw new Error('Update failed')
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-blue-500" /></div>
  if (error || !a) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/hospital/appointments" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const flow = FLOW[a.status] || []
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/hospital/appointments" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{a.appointmentNumber}</h2><p className="text-sm text-neutral-500 mt-1">{a.patientName} · {new Date(a.scheduledAt).toLocaleString('en-GB')}</p></div></div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4 space-y-3">
        <Row label="Status" value={a.status} />
        <Row label="Patient" value={`${a.patientName} (${a.patientNumber})`} />
        <Row label="Doctor" value={a.doctorName || '—'} />
        <Row label="Department" value={a.department || '—'} />
        <Row label="Reason" value={a.reason || '—'} />
      </div>
      {flow.length > 0 && <div className="flex gap-3">{flow.map(f => <button key={f.next} onClick={() => changeStatus(f.next)} disabled={saving} className={'px-5 py-2.5 rounded-xl text-white font-bold text-sm ' + f.color + ' disabled:opacity-50'}>{saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : f.label}</button>)}</div>}
    </div>
  )
}

function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}