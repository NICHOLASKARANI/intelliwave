'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const FLOW: Record<string, {next: string; label: string; color: string}[]> = {
  PENDING: [{next: 'PICKED_UP', label: 'Picked Up', color: 'bg-blue-600'}, {next: 'CANCELLED', label: 'Cancel', color: 'bg-red-600'}],
  PICKED_UP: [{next: 'IN_TRANSIT', label: 'In Transit', color: 'bg-indigo-600'}],
  IN_TRANSIT: [{next: 'DELIVERED', label: 'Delivered', color: 'bg-green-600'}],
}

export default function ShipmentDetailPage({ params }: { params: { id: string } }) {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/fleet/shipments/' + params.id); if (!res.ok) throw new Error('Not found'); const j = await res.json(); setS(j.shipment) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus(st: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/fleet/shipments/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: st }) }); await load() } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-blue-500" /></div>
  if (error || !s) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/fleet/shipments" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const flow = FLOW[s.status] || []
  return (
    <div>
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/fleet/shipments" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{s.shipmentNumber}</h2><p className="text-sm text-neutral-500 mt-1">{s.customerName} · {s.status.replace('_',' ')}</p></div></div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Info label="Vehicle" value={s.vehicleReg || '—'} />
        <Info label="Freight" value={s.freightAmount ? `${s.currency} ${Number(s.freightAmount).toLocaleString()}` : '—'} />
        <Info label="Tracking" value={s.trackingNumber || '—'} />
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Row label="Origin" value={s.originAddress || '—'} />
          <Row label="Destination" value={s.destinationAddress || '—'} />
          <Row label="Pickup At" value={s.pickupAt ? new Date(s.pickupAt).toLocaleString('en-GB') : '—'} />
          <Row label="Delivery At" value={s.deliveryAt ? new Date(s.deliveryAt).toLocaleString('en-GB') : '—'} />
          {s.actualDeliveryAt && <Row label="Delivered" value={new Date(s.actualDeliveryAt).toLocaleString('en-GB')} />}
          {s.cargoDescription && <Row label="Cargo" value={s.cargoDescription} />}
        </div>
      </div>

      {flow.length > 0 && <div className="flex gap-3">{flow.map(f => <button key={f.next} onClick={() => changeStatus(f.next)} disabled={saving} className={'px-5 py-2.5 rounded-xl text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 ' + f.color}>{saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : f.label}</button>)}</div>}
    </div>
  )
}

function Info({ label, value }: any) {
  return <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-bold mt-1">{value}</p></div>
}
function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}