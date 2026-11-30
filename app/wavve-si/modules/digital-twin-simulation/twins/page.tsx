'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Box, Plus, Loader2, RefreshCw, AlertCircle, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Twin { id: string; name: string; assetType: string; status: string; sensorCount: number; openAlerts: number; simulationCount: number; updatedAt: string }

const SC: Record<string, string> = { ACTIVE: 'bg-emerald-900/20 text-emerald-400 border-emerald-800/40', PAUSED: 'bg-amber-900/20 text-amber-400 border-amber-800/40', DECOMMISSIONED: 'bg-neutral-800/40 text-neutral-400' }

export default function TwinsListPage() {
  const router = useRouter()
  const [rows, setRows] = useState<Twin[]>([])
  const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [q, setQ] = useState(''); const [status, setStatus] = useState('')

  async function load() {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status); if (q) params.set('q', q)
      const r = await authedFetch('/api/wavve-si/digital-twin/twins?' + params)
      if (!r.ok) throw new Error('Failed')
      const j = await r.json(); setRows(j.twins || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Box className="w-5 h-5 text-cyan-500" /> Digital Twins</h2><p className="text-sm text-neutral-500 mt-1">Model physical assets and their sensors</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/digital-twin-simulation/twins/new')} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Twin</button>
      </div>

      <div className="flex gap-2 mb-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search twins…" className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
        </div>
        {['', 'ACTIVE', 'PAUSED', 'DECOMMISSIONED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Sensors</th><th className="px-4 py-3">Alerts</th><th className="px-4 py-3">Sims</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-cyan-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No twins yet. Click "New Twin" or a template.</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/digital-twin-simulation/twins/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-neutral-500">{r.assetType}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold border ' + (SC[r.status] || '')}>{r.status}</span></td>
                <td className="px-4 py-3 font-mono">{r.sensorCount}</td>
                <td className="px-4 py-3 font-mono">{r.openAlerts > 0 ? <span className="text-amber-400">{r.openAlerts}</span> : r.openAlerts}</td>
                <td className="px-4 py-3 font-mono">{r.simulationCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}