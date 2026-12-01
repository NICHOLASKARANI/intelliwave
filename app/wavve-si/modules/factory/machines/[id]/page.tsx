'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, Activity, Wrench, AlertTriangle, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function MachineDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try {
      const r = await authedFetch('/api/wavve-si/factory/machines/' + params.id)
      if (!r.ok) throw new Error('Not found')
      setData(await r.json())
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/factory/machines/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-sky-500" /></div>
  if (error || !data) return (<div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/factory/machines" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>)
  const { machine, telemetry, maintenanceLogs, alerts } = data
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/factory/machines" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{machine.name}</h2><p className="text-sm text-neutral-500 mt-1">{machine.code} · {machine.type} · Health {machine.healthScore}%</p></div>
      </div>
      <div className="flex gap-2 mb-6">
        {['ACTIVE','IDLE','MAINTENANCE','FAULT'].map(s => <button key={s} onClick={() => changeStatus(s)} disabled={saving || machine.status === s} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (machine.status === s ? 'bg-sky-600 text-white border-sky-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s}</button>)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Panel title="Recent Telemetry" icon={Activity} color="text-purple-500">
          {telemetry.length === 0 ? <Empty label="No readings" /> : telemetry.slice(0, 10).map((t: any) => <Row key={t.id} left={t.metric} mid={Number(t.value).toFixed(2) + (t.unit ? ' ' + t.unit : '')} right={new Date(t.recordedAt).toLocaleTimeString('en-GB')} />)}
        </Panel>
        <Panel title="Maintenance Logs" icon={Wrench} color="text-amber-500">
          {maintenanceLogs.length === 0 ? <Empty label="No maintenance history" /> : maintenanceLogs.slice(0, 8).map((l: any) => <Row key={l.id} left={l.type} mid={l.description} right={new Date(l.performedAt).toLocaleDateString('en-GB')} />)}
        </Panel>
      </div>
      <Panel title="Open Alerts" icon={AlertTriangle} color="text-red-500">
        {alerts.length === 0 ? <Empty label="No alerts" /> : alerts.filter((a: any) => !a.acknowledged).slice(0, 10).map((a: any) => <Row key={a.id} left={a.severity} mid={a.title} right={new Date(a.createdAt).toLocaleDateString('en-GB')} />)}
      </Panel>
    </div>
  )
}
function Panel({ title, icon: Icon, color, children }: any) {
  return (<div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5"><h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Icon className={`w-4 h-4 ${color}`} /> {title}</h3><div>{children}</div></div>)
}
function Row({ left, mid, right }: any) {
  return (<div className="flex items-center gap-2 py-1.5 border-b border-neutral-100 dark:border-neutral-800/50 text-xs"><span className="font-mono text-neutral-400 w-20 truncate">{left}</span><span className="flex-1 truncate">{mid}</span><span className="text-neutral-500">{right}</span></div>)
}
function Empty({ label }: { label: string }) { return <div className="text-xs text-neutral-500 py-4 text-center">{label}</div> }