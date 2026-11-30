'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Radio, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SimulationsListPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/digital-twin/simulations'); const j = await r.json(); setRows(j.simulations || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Radio className="w-5 h-5 text-emerald-500" /> Simulations</h2><p className="text-sm text-neutral-500 mt-1">Baseline and scenario runs with delta</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Twin</th><th className="px-4 py-3">Scenario</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Δ%</th><th className="px-4 py-3">Started</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No simulations yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/digital-twin-simulation/simulations/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-bold">{r.twinName || '—'}</td>
                <td className="px-4 py-3 text-neutral-500">{r.scenarioName || 'Baseline'}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-emerald-900/20 text-emerald-400">{r.status}</span></td>
                <td className="px-4 py-3 font-mono">{r.summary?.overallDeltaPct ?? 0}%</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.startedAt).toLocaleString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}