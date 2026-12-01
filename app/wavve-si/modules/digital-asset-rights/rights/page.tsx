'use client'
import { useEffect, useState } from 'react'
import { ShieldCheck, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function RightsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/digital-assets/rights'); const j = await r.json(); setRows(j.rights || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-amber-500" /> Rights</h2><p className="text-sm text-neutral-500 mt-1">Copyright, trademark, releases</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Asset</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Holder</th><th className="px-4 py-3">Territory</th><th className="px-4 py-3">Expires</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No rights registered</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-sm font-bold">{r.assetTitle || '—'}</td><td className="px-4 py-3 text-xs">{r.rightType}</td><td className="px-4 py-3">{r.holder}</td><td className="px-4 py-3 text-xs">{r.territory || '—'}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.expiresAt ? new Date(r.expiresAt).toLocaleDateString('en-GB') : 'No expiry'}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}