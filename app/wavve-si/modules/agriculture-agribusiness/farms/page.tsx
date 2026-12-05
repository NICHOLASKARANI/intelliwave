'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Tractor, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { ACTIVE: 'bg-green-900/20 text-green-400', INACTIVE: 'bg-neutral-800/40 text-neutral-400', SEASONAL: 'bg-amber-900/20 text-amber-400' }
export default function FarmsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const j = await authedFetch('/api/wavve-si/agri/farms').then(r => r.json()); setRows(j.farms || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Tractor className="w-5 h-5 text-lime-500" /> Farms</h2><p className="text-sm text-neutral-500 mt-1">Farm portfolio</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/agriculture-agribusiness/farms/new')} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Farm</th><th className="px-4 py-3">County</th><th className="px-4 py-3">Fields</th><th className="px-4 py-3">Active</th><th className="px-4 py-3">Month Sales</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No farms</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/agriculture-agribusiness/farms/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-mono text-xs text-lime-400">{r.code}</td><td className="px-4 py-3 font-bold">{r.name}</td><td className="px-4 py-3 text-xs">{r.county || '—'}</td><td className="px-4 py-3 font-mono">{r.fieldCount}</td><td className="px-4 py-3 font-mono">{r.activePlantings}</td><td className="px-4 py-3 font-mono text-xs">KES {Number(r.monthSalesKes || 0).toFixed(0)}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}