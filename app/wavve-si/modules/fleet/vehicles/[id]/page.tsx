'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Fuel, Package } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/fleet/vehicles/' + params.id); if (!res.ok) throw new Error('Not found'); setData(await res.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-sky-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/fleet/vehicles" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const v = data.vehicle
  return (
    <div>
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/fleet/vehicles" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{v.registrationNumber}</h2><p className="text-sm text-neutral-500 mt-1">{v.make} {v.model} · {v.status}</p></div></div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Info label="Type" value={v.vehicleType} />
        <Info label="Fuel" value={v.fuelType} />
        <Info label="Odometer" value={v.currentOdometerKm ? `${v.currentOdometerKm} km` : '—'} />
        <Info label="Driver" value={v.assignedDriverName || '—'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
          <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-sm flex items-center gap-2"><Fuel className="w-4 h-4 text-amber-500" /> Fuel Logs ({data.fuelLogs.length})</h3><Link href={`/wavve-si/modules/fleet/fuel/new?vehicleId=${v.id}`} className="text-xs font-bold text-amber-400">+ Add</Link></div>
          {data.fuelLogs.length === 0 ? <p className="text-xs text-neutral-500">No fuel logs yet</p> : <div className="space-y-1">{data.fuelLogs.slice(0, 10).map((f: any) => <div key={f.id} className="p-2 rounded bg-neutral-50 dark:bg-neutral-800/50 text-xs"><p className="font-bold">{Number(f.litersFilled).toFixed(1)}L · {f.currency} {Number(f.totalCost).toLocaleString()}</p><p className="text-neutral-500">{new Date(f.filledAt).toLocaleDateString('en-GB')} · {f.fuelStation || '—'}</p></div>)}</div>}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
          <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-sm flex items-center gap-2"><Package className="w-4 h-4 text-blue-500" /> Shipments ({data.shipments.length})</h3><Link href="/wavve-si/modules/fleet/shipments/new" className="text-xs font-bold text-blue-400">+ New</Link></div>
          {data.shipments.length === 0 ? <p className="text-xs text-neutral-500">No shipments yet</p> : <div className="space-y-1">{data.shipments.slice(0, 10).map((s: any) => <div key={s.id} className="p-2 rounded bg-neutral-50 dark:bg-neutral-800/50 text-xs"><p className="font-bold">{s.shipmentNumber}</p><p className="text-neutral-500">{s.customerName || '—'} · {s.status}</p></div>)}</div>}
        </div>
      </div>
    </div>
  )
}

function Info({ label, value }: any) {
  return <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-bold mt-1">{value}</p></div>
}