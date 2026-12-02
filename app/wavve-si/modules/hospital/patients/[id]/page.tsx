'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus, FileText } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function PatientDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    try {
      const res = await authedFetch('/api/wavve-si/hospital/patients/' + params.id)
      if (!res.ok) throw new Error('Not found')
      setData(await res.json())
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-rose-500" /></div>
  if (error || !data) return (
    <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/hospital/patients" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>
  )

  const p = data.patient
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/hospital/patients" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{p.fullName}</h2><p className="text-sm text-neutral-500 mt-1">{p.patientNumber} · {p.gender || '—'} · Blood {p.bloodGroup || '—'}</p></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500 mb-1">Phone</p><p className="font-bold">{p.phone || '—'}</p></div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500 mb-1">Email</p><p className="font-bold">{p.email || '—'}</p></div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500 mb-1">Allergies</p><p className="font-bold text-sm">{p.allergies || '—'}</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section title="Medical Records" items={data.medicalRecords} renderItem={(m: any) => (<><p className="font-bold text-sm">{m.diagnosis || m.chiefComplaint || 'Visit'}</p><p className="text-xs text-neutral-500 mt-1">{new Date(m.visitDate).toLocaleDateString('en-GB')} · {m.doctorName || '—'}</p></>)} emptyMsg="No records yet" addHref={`/wavve-si/modules/hospital/records/new?patientId=${p.id}`} />
        <Section title="Appointments" items={data.appointments} renderItem={(a: any) => (<><p className="font-bold text-sm">{a.appointmentNumber}</p><p className="text-xs text-neutral-500 mt-1">{new Date(a.scheduledAt).toLocaleString('en-GB')} · {a.status}</p></>)} emptyMsg="No appointments" addHref={`/wavve-si/modules/hospital/appointments/new?patientId=${p.id}`} />
        <Section title="Lab Orders" items={data.labOrders} renderItem={(l: any) => (<><p className="font-bold text-sm">{l.testName}</p><p className="text-xs text-neutral-500 mt-1">{l.orderNumber} · {l.status}</p></>)} emptyMsg="No labs" addHref={`/wavve-si/modules/hospital/labs/new?patientId=${p.id}`} />
        <Section title="Admissions" items={data.admissions} renderItem={(a: any) => (<><p className="font-bold text-sm">{a.admissionNumber}</p><p className="text-xs text-neutral-500 mt-1">{new Date(a.admittedAt).toLocaleDateString('en-GB')} · {a.status}</p></>)} emptyMsg="No admissions" addHref={`/wavve-si/modules/hospital/admissions/new?patientId=${p.id}`} />
      </div>
    </div>
  )
}

function Section({ title, items, renderItem, emptyMsg, addHref }: any) {
  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
      <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-sm flex items-center gap-2"><FileText className="w-4 h-4 text-rose-500" /> {title}</h3><Link href={addHref} className="text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1"><Plus className="w-3 h-3" /> Add</Link></div>
      {items.length === 0 ? <p className="text-xs text-neutral-500">{emptyMsg}</p> : <div className="space-y-2">{items.slice(0, 5).map((it: any, i: number) => <div key={it.id || i} className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/50">{renderItem(it)}</div>)}</div>}
    </div>
  )
}