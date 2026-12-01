'use client'
import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function AlertsPage() {
  const [alerts, setAlerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/factory/maintenance/alerts').then(r => r.json()); setAlerts(r.alerts || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function ack(id: string) {
    setSaving(id)
    try { await authedFetch('/api/wavve-si/factory/maintenance/alerts', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); await load() } finally { setSaving('') }
  }
  const sev = (s: string) => s === 'CRITICAL' ? 'bg-red-900/20 text-red-400 border-red-800/40' : s === 'WARNING' ? 'bg-amber-900/20 text-amber-400 border-amber-800/40' : 'bg-neutral-900/20 text-neutral-400 border-neutral-800/40'
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-500" /> Maintenance Alerts</h2><p className="text-sm text-neutral-500 mt-1">Predictive and threshold-based alerts</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Severity</th><th className="px-4 py-3">Machine</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Predicted Failure</th><th className="px-4 py-3">Acknowledged</th><th className="px-4 py-3">Actions</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-red-500" /></td></tr>}
            {!loading && alerts.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No alerts</td></tr>}
            {!loading && alerts.map(a => (<tr key={a.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold border ' + sev(a.severity)}>{a.severity}</span></td><td className="px-4 py-3 font-bold">{a.machineName} <span className="text-neutral-500 text-xs">({a.machineCode})</span></td><td className="px-4 py-3">{a.title}</td><td className="px-4 py-3 text-neutral-500 text-xs">{a.predictedFailureAt ? new Date(a.predictedFailureAt).toLocaleDateString('en-GB') : '—'}</td><td className="px-4 py-3">{a.acknowledged ? <span className="text-green-400 text-xs flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Yes</span> : <span className="text-amber-400 text-xs">Pending</span>}</td><td className="px-4 py-3">{!a.acknowledged && <button onClick={() => ack(a.id)} disabled={saving === a.id} className="px-2 py-1 rounded text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold disabled:opacity-50">{saving === a.id ? '…' : 'Acknowledge'}</button>}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}