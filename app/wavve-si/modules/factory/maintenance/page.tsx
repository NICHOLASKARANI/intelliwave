'use client'
import { useEffect, useState } from 'react'
import { Wrench, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function MaintenancePage() {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/factory/maintenance/logs').then(r => r.json()); setLogs(r.logs || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Wrench className="w-5 h-5 text-amber-500" /> Maintenance History</h2><p className="text-sm text-neutral-500 mt-1">All maintenance performed across the fleet</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Machine</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Technician</th><th className="px-4 py-3">Cost</th><th className="px-4 py-3">Date</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && logs.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No maintenance logs yet</td></tr>}
            {!loading && logs.map(l => (<tr key={l.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{l.machineName} <span className="text-neutral-500 text-xs">({l.machineCode})</span></td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-amber-900/20 text-amber-400">{l.type}</span></td><td className="px-4 py-3 text-neutral-500">{l.description}</td><td className="px-4 py-3 text-neutral-500">{l.technician || '—'}</td><td className="px-4 py-3 font-mono">{l.cost ? 'KES ' + Number(l.cost).toFixed(2) : '—'}</td><td className="px-4 py-3 text-neutral-500 text-xs">{new Date(l.performedAt).toLocaleDateString('en-GB')}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}