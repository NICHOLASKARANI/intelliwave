'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NodeDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ node: null, storage: [], networks: [], metrics: [], incidents: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [metricKey, setMetricKey] = useState('cpu_pct'); const [value, setValue] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/cloud/nodes/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function addMetric() {
    if (!value) return; setBusy(true)
    try { const r = await authedFetch('/api/wavve-si/cloud/metrics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId: params.id, metricKey, value: Number(value) }) }); if (!r.ok) throw new Error('Failed'); setValue(''); await load() } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-blue-500" /></div>
  if (!data.node) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/nodes" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.node.name}</h2><p className="text-sm text-neutral-500 font-mono">{data.node.code} · {data.node.provider} · {data.node.status}</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-3">Add Metric</h3>
        <div className="flex gap-2 flex-wrap">
          <select value={metricKey} onChange={e => setMetricKey(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option>cpu_pct</option><option>mem_pct</option><option>disk_pct</option><option>net_mbps</option></select>
          <input type="number" step="0.01" value={value} onChange={e => setValue(e.target.value)} placeholder="Value" className="flex-1 min-w-[120px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <button onClick={addMetric} disabled={busy || !value} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Storage ({data.storage.length})</h3>
          {data.storage.length === 0 ? <div className="text-sm text-neutral-500 py-2">No storage</div> : data.storage.map((v: any) => (<div key={v.id} className="text-xs py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2"><span className="font-bold">{v.name}</span><span className="text-neutral-500">{v.volumeType}</span><span className="ml-auto font-mono">{v.usedGb}/{v.sizeGb}GB</span></div>))}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Networks ({data.networks.length})</h3>
          {data.networks.length === 0 ? <div className="text-sm text-neutral-500 py-2">No networks</div> : data.networks.map((n: any) => (<div key={n.id} className="text-xs py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2"><span className="font-bold">{n.name}</span><span className="ml-auto font-mono">{n.cidr}</span></div>))}
        </div>
      </div>
      <h3 className="text-sm font-bold mb-2 mt-4">Open Incidents ({data.incidents.filter((x: any) => x.status === 'OPEN').length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        {data.incidents.length === 0 ? <div className="text-sm text-neutral-500 py-2">No incidents</div> : data.incidents.map((i: any) => (
          <div key={i.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2">
            <span className="px-2 py-1 rounded text-xs font-bold bg-red-900/20 text-red-400">{i.severity}</span>
            <span className="font-bold text-sm">{i.title}</span>
            <span className="ml-auto px-2 py-0.5 rounded text-xs bg-neutral-800/40">{i.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}