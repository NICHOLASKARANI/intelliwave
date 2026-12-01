'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ClientDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [delta, setDelta] = useState(0)
  const [adjusting, setAdjusting] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/salon/clients/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function adjustPoints() {
    if (!delta) return
    setAdjusting(true)
    try { await authedFetch('/api/wavve-si/salon/clients/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pointsDelta: delta }) }); setDelta(0); await load() } finally { setAdjusting(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-pink-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { client: cl, recentAppointments, stats } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/beauty-salon-spa/clients" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">{cl.name}</h2><p className="text-sm text-neutral-500">{cl.phone || cl.email || '—'} · Tier {cl.loyaltyTier}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Info label="Total Appointments" value={String(stats.cnt)} />
        <Info label="Total Spent" value={'KES ' + Number(stats.total).toFixed(0)} />
        <Info label="Loyalty Points" value={String(cl.loyaltyPoints)} />
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-2">Adjust Points</h3>
        <div className="flex gap-2">
          <input type="number" value={delta} onChange={e => setDelta(parseInt(e.target.value)||0)} className="flex-1 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" placeholder="± points" />
          <button onClick={adjustPoints} disabled={adjusting || !delta} className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm disabled:opacity-50 flex items-center gap-2"><Plus className="w-4 h-4" /> Apply</button>
        </div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <h3 className="text-sm font-bold mb-3">Recent Appointments ({recentAppointments.length})</h3>
        {recentAppointments.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : recentAppointments.slice(0, 10).map((a: any) => (
          <div key={a.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
            <span className="text-neutral-500 w-32">{new Date(a.startAt).toLocaleDateString('en-GB')}</span>
            <span className="font-bold">{a.serviceName}</span>
            <span className="text-neutral-500">{a.staffName || '—'}</span>
            <span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{a.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}