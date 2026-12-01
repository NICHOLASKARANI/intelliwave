'use client'
import { useEffect, useState } from 'react'
import { Activity, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function TelemetryPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [machines, setMachines] = useState<any[]>([])
  const [machineId, setMachineId] = useState('')
  const [metric, setMetric] = useState('')
  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (machineId) params.set('machineId', machineId)
      if (metric) params.set('metric', metric)
      const [r1, r2] = await Promise.all([authedFetch('/api/wavve-si/factory/telemetry?' + params.toString()).then(r => r.json()), authedFetch('/api/wavve-si/factory/machines').then(r => r.json())])
      setRows(r1.readings || []); setMachines(r2.machines || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [machineId, metric])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Activity className="w-5 h-5 text-purple-500" /> Telemetry</h2><p className="text-sm text-neutral-500 mt-1">Live and historic sensor readings</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <select value={machineId} onChange={e => setMachineId(e.target.value)} className="px-3 py-1.5 rounded-lg text-xs border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900"><option value="">All machines</option>{machines.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <input value={metric} onChange={e => setMetric(e.target.value)} placeholder="metric (temp, rpm…)" className="px-3 py-1.5 rounded-lg text-xs border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900" />
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Machine</th><th className="px-4 py-3">Metric</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Recorded</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-purple-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No telemetry readings yet</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3">{r.machineName} <span className="text-neutral-500 text-xs">({r.machineCode})</span></td><td className="px-4 py-3 font-mono text-xs">{r.metric}</td><td className="px-4 py-3 font-mono">{Number(r.value).toFixed(2)}{r.unit ? ' ' + r.unit : ''}</td><td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (r.status === 'CRITICAL' ? 'bg-red-900/20 text-red-400' : r.status === 'WARNING' ? 'bg-amber-900/20 text-amber-400' : 'bg-green-900/20 text-green-400')}>{r.status}</span></td><td className="px-4 py-3 text-neutral-500 text-xs">{new Date(r.recordedAt).toLocaleString('en-GB')}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}