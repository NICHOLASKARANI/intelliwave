'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Grid3X3, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function BinsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/warehouse/bins'); const j = await res.json(); setRows(j.bins || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Grid3X3 className="w-5 h-5 text-cyan-500" /> Bins</h2><p className="text-sm text-neutral-500 mt-1">Storage locations</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/warehouse/bins/new')} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Bin</button>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Bin Code</th><th className="px-4 py-3">Zone</th><th className="px-4 py-3">Aisle/Rack</th><th className="px-4 py-3">Occupancy</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-cyan-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No bins yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs text-cyan-400">{r.binCode}</td>
                <td className="px-4 py-3 text-neutral-500">{r.zone || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.aisle ? `${r.aisle}/${r.rack}` : '—'}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.currentOccupancy || 0}/{r.capacity || 0}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-xs bg-cyan-900/20 text-cyan-400">{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}