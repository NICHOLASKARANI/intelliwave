'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Calendar, Wrench } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/rental/vehicles/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/rental/vehicles/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-cyan-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { vehicle: v, recentReservations, maintenanceHistory } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/car-booking-rental/vehicles" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{v.registration} — {v.make} {v.model}</h2><p className="text-sm text-neutral-500 mt-1">{v.category} · {v.transmission} · {v.fuelType} · {v.seats} seats · KES {Number(v.dailyRateKes).toFixed(0)}/day</p></div></div>
      <div className="flex gap-2 mb-6 flex-wrap">
        {['AVAILABLE','RENTED','MAINTENANCE','RESERVED','RETIRED'].map(s => <button key={s} onClick={() => changeStatus(s)} disabled={saving || v.status === s} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (v.status === s ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s}</button>)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Calendar className="w-4 h-4 text-pink-500" /> Recent Reservations ({recentReservations.length})</h3>
          {recentReservations.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : recentReservations.slice(0, 8).map((r: any) => (
            <div key={r.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
              <span className="text-neutral-500 w-24">{new Date(r.startAt).toLocaleDateString('en-GB')}</span>
              <span className="font-bold">{r.customerName}</span>
              <span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{r.status}</span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Wrench className="w-4 h-4 text-amber-500" /> Maintenance ({maintenanceHistory.length})</h3>
          {maintenanceHistory.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : maintenanceHistory.slice(0, 8).map((m: any) => (
            <div key={m.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs">
              <div className="flex items-center gap-2"><span className="font-bold">{m.type}</span><span className="text-neutral-500">{new Date(m.performedAt).toLocaleDateString('en-GB')}</span></div>
              <div className="text-neutral-500 mt-0.5">{m.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}