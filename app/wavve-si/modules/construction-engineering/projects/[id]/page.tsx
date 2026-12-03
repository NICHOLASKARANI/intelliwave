'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, MapPin, CalendarRange } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ProjectDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/construction/projects/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-yellow-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { project: p, sites, schedules, taskStats, boqTotalKes, activeSubcontractors, inspectionCount, subcontractorTotalKes } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/construction-engineering/projects" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">{p.code} — {p.name}</h2><p className="text-sm text-neutral-500">{p.clientName || '—'} · {p.location || '—'} · {p.status}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Stat label="Tasks" value={`${taskStats.done}/${taskStats.total}`} sub="done / total" />
        <Stat label="BOQ Total" value={'KES ' + Number(boqTotalKes).toFixed(0)} />
        <Stat label="Subcontractors" value={String(activeSubcontractors)} sub={'KES ' + Number(subcontractorTotalKes).toFixed(0)} />
        <Stat label="Inspections" value={String(inspectionCount)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title="Sites" icon={MapPin} color="text-yellow-500">
          {sites.length === 0 ? <Empty /> : sites.map((s: any) => (<div key={s.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{s.name}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{s.status}</span></div><div className="text-neutral-500 mt-0.5">{s.address || '—'} · {s.siteManager || '—'}</div></div>))}
        </Panel>
        <Panel title="Schedules" icon={CalendarRange} color="text-orange-500">
          {schedules.length === 0 ? <Empty /> : schedules.map((s: any) => (<div key={s.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{s.name}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{s.status}</span></div><div className="text-neutral-500 mt-0.5">{new Date(s.startDate).toLocaleDateString('en-GB')}{s.endDate ? ' → ' + new Date(s.endDate).toLocaleDateString('en-GB') : ''}</div></div>))}
        </Panel>
      </div>
    </div>
  )
}
function Stat({ label, value, sub }: any) { return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-lg font-mono font-bold">{value}</div>{sub && <div className="text-xs text-neutral-500 mt-1">{sub}</div>}</div>) }
function Panel({ title, icon: Icon, color, children }: any) { return (<div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Icon className={`w-4 h-4 ${color}`} /> {title}</h3><div>{children}</div></div>) }
function Empty() { return <div className="text-sm text-neutral-500 py-2">None</div> }