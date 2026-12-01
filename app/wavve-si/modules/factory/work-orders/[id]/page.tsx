'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, PlayCircle, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function WorkOrderDetailPage({ params }: { params: { id: string } }) {
  const [wo, setWo] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try {
      const r = await authedFetch('/api/wavve-si/factory/work-orders/' + params.id)
      if (!r.ok) throw new Error('Not found')
      const j = await r.json(); setWo(j.workOrder)
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/factory/work-orders/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (error || !wo) return (<div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/factory/work-orders" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>)
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/factory/work-orders" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{wo.orderNumber} — {wo.productName}</h2><p className="text-sm text-neutral-500 mt-1">Qty {wo.quantity} · {wo.status} · {wo.priority}</p></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Info label="Machine" value={wo.machineName ? `${wo.machineName} (${wo.machineCode})` : '—'} />
        <Info label="Scheduled" value={wo.scheduledStart ? new Date(wo.scheduledStart).toLocaleString('en-GB') : '—'} />
        <Info label="Actual Start" value={wo.actualStart ? new Date(wo.actualStart).toLocaleString('en-GB') : '—'} />
        <Info label="Actual End" value={wo.actualEnd ? new Date(wo.actualEnd).toLocaleString('en-GB') : '—'} />
      </div>
      <div className="flex gap-3">
        {wo.status === 'PLANNED' && <button onClick={() => changeStatus('IN_PROGRESS')} disabled={saving} className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><PlayCircle className="w-4 h-4" /> Start</button>}
        {wo.status === 'IN_PROGRESS' && <button onClick={() => changeStatus('COMPLETED')} disabled={saving} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><CheckCircle2 className="w-4 h-4" /> Complete</button>}
        {(wo.status === 'PLANNED' || wo.status === 'IN_PROGRESS') && <button onClick={() => changeStatus('CANCELLED')} disabled={saving} className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><XCircle className="w-4 h-4" /> Cancel</button>}
      </div>
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}