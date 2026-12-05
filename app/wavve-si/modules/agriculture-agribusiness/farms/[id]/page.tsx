'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Map, Calendar, Leaf, ShoppingCart } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function FarmDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/agri/farms/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-lime-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { farm: f, fields, plantings, livestock, recentSales } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/agriculture-agribusiness/farms" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{f.code} — {f.name}</h2><p className="text-sm text-neutral-500 mt-1">{f.county || '—'} · {f.sizeAcres ? Number(f.sizeAcres).toFixed(1) + ' acres' : '—'} · {f.status}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Stat label="Fields" value={String(fields.length)} />
        <Stat label="Active Plantings" value={String(plantings.length)} />
        <Stat label="Livestock Batches" value={String(livestock.length)} />
        <Stat label="Recent Sales" value={String(recentSales.length)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Panel title={`Fields (${fields.length})`} icon={Map} color="text-lime-500">
          {fields.length === 0 ? <Empty /> : fields.map((f: any) => (<div key={f.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{f.name}</span><span className="font-mono text-neutral-500">{f.code}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{f.status}</span></div><div className="text-neutral-500 mt-0.5">{f.sizeAcres ? Number(f.sizeAcres).toFixed(1) + ' acres · ' : ''}{f.irrigationType || '—'}</div></div>))}
        </Panel>
        <Panel title={`Active Plantings (${plantings.length})`} icon={Calendar} color="text-emerald-500">
          {plantings.length === 0 ? <Empty /> : plantings.slice(0, 8).map((p: any) => (<div key={p.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{p.cropName}</span><span className="text-neutral-500">{p.fieldName}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{p.status}</span></div><div className="text-neutral-500 mt-0.5">Planted {new Date(p.plantedAt).toLocaleDateString('en-GB')}{p.expectedHarvestAt ? ' · Expected ' + new Date(p.expectedHarvestAt).toLocaleDateString('en-GB') : ''}</div></div>))}
        </Panel>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title={`Livestock (${livestock.length})`} icon={Leaf} color="text-amber-500">
          {livestock.length === 0 ? <Empty /> : livestock.map((l: any) => (<div key={l.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-mono text-amber-400">{l.tag}</span><span className="font-bold">{l.species} {l.breed ? '· ' + l.breed : ''}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{l.healthStatus}</span></div><div className="text-neutral-500 mt-0.5">Count: {l.count}</div></div>))}
        </Panel>
        <Panel title={`Recent Sales (${recentSales.length})`} icon={ShoppingCart} color="text-sky-500">
          {recentSales.length === 0 ? <Empty /> : recentSales.map((s: any) => (<div key={s.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="text-neutral-500">{new Date(s.soldAt).toLocaleDateString('en-GB')}</span><span className="font-bold">{s.buyerName}</span><span className="ml-auto font-mono">KES {Number(s.totalKes).toFixed(0)}</span></div><div className="text-neutral-500 mt-0.5">{s.cropName || '—'} · {Number(s.quantity).toFixed(1)} {s.unit} · {s.channel}</div></div>))}
        </Panel>
      </div>
    </div>
  )
}
function Stat({ label, value }: any) { return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-lg font-mono font-bold">{value}</div></div>) }
function Panel({ title, icon: Icon, color, children }: any) { return (<div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Icon className={`w-4 h-4 ${color}`} /> {title}</h3><div>{children}</div></div>) }
function Empty() { return <div className="text-sm text-neutral-500 py-2">None</div> }