'use client'
import { useEffect, useState } from 'react'
import { Wallet, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CollectionsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/municipal-revenue/collections'); const j = await r.json(); setRows(j.collections || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Wallet className="w-5 h-5 text-teal-500" /> Collections</h2><p className="text-sm text-neutral-500 mt-1">All received payments</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Payer</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Ref</th><th className="px-4 py-3">When</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-teal-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No collections</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{r.payerName || '—'}<div className="text-xs text-neutral-500">{r.payerPhone || '—'}</div></td><td className="px-4 py-3 font-mono">{Number(r.amountKes).toLocaleString()}</td><td className="px-4 py-3 text-xs">{r.method}</td><td className="px-4 py-3 font-mono text-xs">{r.paymentRef || '—'}</td><td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.receivedAt).toLocaleString('en-GB')}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}