'use client'
import { useEffect, useState } from 'react'
import { MessageSquare, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function AppealsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/social-welfare/appeals'); const j = await r.json(); setRows(j.appeals || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function resolve(id: string, status: string) { await authedFetch('/api/wavve-si/social-welfare/appeals', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status, resolution: status === 'UPHELD' ? 'Upheld' : 'Dismissed' }) }); await load() }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><MessageSquare className="w-5 h-5 text-violet-500" /> Appeals</h2><p className="text-sm text-neutral-500 mt-1">Beneficiary appeals</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">No</th><th className="px-4 py-3">Appellant</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">Status</th><th /></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-violet-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No appeals</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs">{r.appealNo}</td><td className="px-4 py-3 font-bold">{r.appellantName}</td><td className="px-4 py-3 text-xs">{r.reason}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td><td className="px-4 py-3 text-right">{r.status === 'PENDING' && <div className="flex gap-1 justify-end"><button onClick={() => resolve(r.id, 'UPHELD')} className="px-2 py-1 text-xs rounded bg-emerald-600 hover:bg-emerald-700 text-white">Uphold</button><button onClick={() => resolve(r.id, 'DISMISSED')} className="px-2 py-1 text-xs rounded bg-red-600 hover:bg-red-700 text-white">Dismiss</button></div>}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}