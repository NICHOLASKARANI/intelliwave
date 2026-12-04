'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, ListChecks, Clock, Calendar, FileText } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function MatterDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/law/matters/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-slate-400" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { matter: m, tasks, timeEntries, courtDates, documents, invoices, timeStats } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/law-firm/matters" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{m.matterNumber} — {m.title}</h2><p className="text-sm text-neutral-500 mt-1">{m.clientName} · {m.matterType} · {m.status}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Stat label="Time Recorded" value={'KES ' + Number(timeStats.total).toFixed(0)} sub={timeStats.cnt + ' entries'} />
        <Stat label="Unbilled Tasks" value={String(tasks.filter((t: any) => t.status !== 'DONE').length)} />
        <Stat label="Upcoming Court" value={String(courtDates.filter((c: any) => new Date(c.scheduledAt) > new Date()).length)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Panel title={`Tasks (${tasks.length})`} icon={ListChecks} color="text-amber-500">
          {tasks.length === 0 ? <Empty /> : tasks.slice(0, 6).map((t: any) => (<div key={t.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{t.title}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{t.status}</span></div>{t.dueAt && <div className="text-neutral-500 mt-0.5">Due {new Date(t.dueAt).toLocaleDateString('en-GB')}</div>}</div>))}
        </Panel>
        <Panel title={`Time Entries (${timeEntries.length})`} icon={Clock} color="text-sky-500">
          {timeEntries.length === 0 ? <Empty /> : timeEntries.slice(0, 6).map((t: any) => (<div key={t.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{t.lawyer}</span><span className="text-neutral-500">{t.activity}</span><span className="ml-auto font-mono">KES {Number(t.amountKes).toFixed(0)}</span></div><div className="text-neutral-500 mt-0.5">{t.minutes}min · {new Date(t.workedAt).toLocaleDateString('en-GB')}</div></div>))}
        </Panel>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title={`Court Dates (${courtDates.length})`} icon={Calendar} color="text-red-500">
          {courtDates.length === 0 ? <Empty /> : courtDates.slice(0, 6).map((c: any) => (<div key={c.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{c.title}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{c.status}</span></div><div className="text-neutral-500 mt-0.5">{new Date(c.scheduledAt).toLocaleString('en-GB')} · {c.court || '—'}</div></div>))}
        </Panel>
        <Panel title={`Documents (${documents.length})`} icon={FileText} color="text-purple-500">
          {documents.length === 0 ? <Empty /> : documents.slice(0, 6).map((d: any) => (<div key={d.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-bold">{d.title}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{d.kind}</span></div>{d.externalUrl && <a href={d.externalUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:underline break-all">{d.externalUrl}</a>}</div>))}
        </Panel>
      </div>
    </div>
  )
}
function Stat({ label, value, sub }: any) { return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-lg font-mono font-bold">{value}</div>{sub && <div className="text-xs text-neutral-500 mt-1">{sub}</div>}</div>) }
function Panel({ title, icon: Icon, color, children }: any) { return (<div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Icon className={`w-4 h-4 ${color}`} /> {title}</h3><div>{children}</div></div>) }
function Empty() { return <div className="text-sm text-neutral-500 py-2">None</div> }