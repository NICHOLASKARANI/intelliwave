'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Cpu, Plus, Loader2, RefreshCw, AlertCircle, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SC: Record<string, string> = { ACTIVE: 'bg-emerald-900/20 text-emerald-400', OFFLINE: 'bg-neutral-800/40 text-neutral-400', MAINTENANCE: 'bg-amber-900/20 text-amber-400', DECOMMISSIONED: 'bg-red-900/20 text-red-400' }

export default function DevicesListPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [q, setQ] = useState(''); const [status, setStatus] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status); if (q) params.set('q', q)
      const r = await authedFetch('/api/wavve-si/smart-metering/devices?' + params)
      if (!r.ok) throw new Error('Failed')
      const j = await r.json(); setRows(j.devices || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Cpu className="w-5 h-5 text-orange-500" /> Devices</h2><p className="text-sm text-neutral-500 mt-1">Meters, sensors, gateways</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/smart-metering-iot/devices/new')} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Register</button>
      </div>
      <div className="flex gap-2 mb-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search devices…" className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
        </div>
        {['', 'ACTIVE', 'OFFLINE', 'MAINTENANCE'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-orange-600 text-white border-orange-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Telemetry</th><th className="px-4 py-3">Alerts</th><th className="px-4 py-3">Last Seen</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-orange-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No devices yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/smart-metering-iot/devices/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-bold">{r.name}<div className="text-xs text-neutral-500 font-mono">{r.serialNumber || r.meterNumber || '—'}</div></td>
                <td className="px-4 py-3 text-neutral-500">{r.deviceType} · {r.protocol}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold ' + (SC[r.status] || '')}>{r.status}</span></td>
                <td className="px-4 py-3 font-mono">{r.telemetryCount}</td>
                <td className="px-4 py-3 font-mono">{r.openAlerts > 0 ? <span className="text-amber-400">{r.openAlerts}</span> : r.openAlerts}</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{r.lastSeenAt ? new Date(r.lastSeenAt).toLocaleString('en-GB') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}