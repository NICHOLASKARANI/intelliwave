'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AppointmentDetailPage({ params }: { params: { id: string } }) {
  const [a, setA] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try {
      const r = await authedFetch('/api/wavve-si/salon/appointments/' + params.id)
      if (!r.ok) throw new Error('Not found')
      const j = await r.json(); setA(j.appointment)
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/salon/appointments/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-pink-500" /></div>
  if (error || !a) return (<div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/beauty-salon-spa/appointments" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>)
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/beauty-salon-spa/appointments" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{a.clientName} — {a.serviceName}</h2><p className="text-sm text-neutral-500 mt-1">{new Date(a.startAt).toLocaleString('en-GB')} · {a.status}</p></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Info label="Client Phone" value={a.clientPhone || '—'} />
        <Info label="Staff" value={a.staffName || '—'} />
        <Info label="Price" value={'KES ' + Number(a.priceKes).toFixed(2)} />
        <Info label="Duration" value={new Date(a.endAt).getTime() - new Date(a.startAt).getTime() > 0 ? Math.round((new Date(a.endAt).getTime() - new Date(a.startAt).getTime())/60000) + ' min' : '—'} />
      </div>
      {a.notes && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Notes</h3><p className="text-sm">{a.notes}</p></div>}
      <div className="flex gap-2 flex-wrap">
        {a.status === 'BOOKED' && <button onClick={() => changeStatus('CONFIRMED')} disabled={saving} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm">Confirm</button>}
        {(a.status === 'BOOKED' || a.status === 'CONFIRMED') && <button onClick={() => changeStatus('IN_PROGRESS')} disabled={saving} className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm">Start</button>}
        {a.status === 'IN_PROGRESS' && <button onClick={() => changeStatus('COMPLETED')} disabled={saving} className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> Complete</button>}
        {(a.status === 'BOOKED' || a.status === 'CONFIRMED') && <>
          <button onClick={() => changeStatus('CANCELLED')} disabled={saving} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm">Cancel</button>
          <button onClick={() => changeStatus('NO_SHOW')} disabled={saving} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2"><XCircle className="w-4 h-4" /> No Show</button>
        </>}
      </div>
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}