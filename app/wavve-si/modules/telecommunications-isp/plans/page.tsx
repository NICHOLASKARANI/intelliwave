'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Wifi, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function PlansPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/isp/plans'); const j = await r.json(); setRows(j.plans || []) }
    catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Wifi className="w-5 h-5 text-cyan-500" /> Service Plans</h2>
          <p className="text-sm text-neutral-500 mt-1">Internet packages available to subscribers</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => router.push('/wavve-si/modules/telecommunications-isp/plans/new')} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Plan
        </button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Name</th><th className="px-4 py-3">Speed</th><th className="px-4 py-3">Data Cap</th><th className="px-4 py-3 text-right">Price</th><th className="px-4 py-3">Status</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-cyan-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No plans yet — click Add Plan</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3">{r.speedMbps} Mbps</td>
                <td className="px-4 py-3 text-neutral-500">{r.dataCapGb ? r.dataCapGb + ' GB' : 'Unlimited'}</td>
                <td className="px-4 py-3 text-right font-mono">KES {Number(r.price).toFixed(2)}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.isActive ? 'bg-green-900/20 text-green-400' : 'bg-neutral-900/20 text-neutral-400')}>{r.isActive ? 'ACTIVE' : 'INACTIVE'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}