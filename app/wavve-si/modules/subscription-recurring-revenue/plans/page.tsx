'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Layers, Plus, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function PlansListPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  async function load() { setLoading(true); setError(''); try { const r = await authedFetch('/api/wavve-si/recurring-revenue/plans'); if (!r.ok) throw new Error('Failed'); const j = await r.json(); setRows(j.plans || []) } catch (e: any) { setError(e.message) } finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-teal-500" /> Billing Plans</h2><p className="text-sm text-neutral-500 mt-1">Pricing tiers and intervals</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/subscription-recurring-revenue/plans/new')} className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Plan</button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Model</th><th className="px-4 py-3">Interval</th><th className="px-4 py-3">Base KES</th><th className="px-4 py-3">Active Subs</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-teal-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No plans yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/subscription-recurring-revenue/plans/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-teal-400">{r.code}</td>
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-neutral-500">{r.billingModel}</td>
                <td className="px-4 py-3 text-neutral-500">{r.interval}</td>
                <td className="px-4 py-3 font-mono">{r.basePriceKes}</td>
                <td className="px-4 py-3 font-mono">{r.activeSubscriptions}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (r.status === 'ACTIVE' ? 'bg-emerald-900/20 text-emerald-400' : 'bg-neutral-800/40 text-neutral-400')}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}