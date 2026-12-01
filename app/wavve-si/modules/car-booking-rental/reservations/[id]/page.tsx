'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ReservationDetailPage({ params }: { params: { id: string } }) {
  const [r, setR] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/rental/reservations/' + params.id); if (!res.ok) throw new Error('Not found'); const j = await res.json(); setR(j.reservation) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/rental/reservations/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-cyan-500" /></div>
  if (!r) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/car-booking-rental/reservations" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{r.referenceNumber} — {r.customerName}</h2><p className="text-sm text-neutral-500 mt-1">{r.status} · {r.paymentStatus}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <Info label="Vehicle" value={`${r.vehicleReg} · ${r.vehicleMake} ${r.vehicleModel}`} />
        <Info label="Driver" value={r.driverName || 'Self-drive'} />
        <Info label="Dates" value={`${new Date(r.startAt).toLocaleString('en-GB')} → ${new Date(r.endAt).toLocaleString('en-GB')}`} />
        <Info label="Total" value={'KES ' + Number(r.totalKes).toFixed(2)} />
        <Info label="Deposit" value={'KES ' + Number(r.depositKes).toFixed(2)} />
        <Info label="Customer Contact" value={r.customerPhone || r.customerEmail || '—'} />
      </div>
      <div className="flex gap-2 flex-wrap">
        {r.status === 'RESERVED' && <button onClick={() => changeStatus('CONFIRMED')} disabled={saving} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm">Confirm</button>}
        {(r.status === 'RESERVED' || r.status === 'CONFIRMED') && <button onClick={() => changeStatus('PICKED_UP')} disabled={saving} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm">Pick Up</button>}
        {r.status === 'PICKED_UP' && <button onClick={() => changeStatus('RETURNED')} disabled={saving} className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> Return</button>}
        {(r.status === 'RESERVED' || r.status === 'CONFIRMED') && <>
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