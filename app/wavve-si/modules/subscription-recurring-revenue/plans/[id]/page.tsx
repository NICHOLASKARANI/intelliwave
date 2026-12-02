'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function PlanDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ plan: null, tiers: [], cycles: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/recurring-revenue/plans/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-teal-500" /></div>
  if (!data.plan) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/subscription-recurring-revenue/plans" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.plan.name}</h2><p className="text-sm text-neutral-500 font-mono">{data.plan.code} · {data.plan.billingModel} · {data.plan.interval}</p></div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Base KES</div><div className="text-lg font-mono font-bold">{data.plan.basePriceKes}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Trial Days</div><div className="text-lg font-mono font-bold">{data.plan.trialDays}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Grace Days</div><div className="text-lg font-mono font-bold">{data.plan.graceDays}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Status</div><div className="text-lg font-bold text-emerald-400">{data.plan.status}</div></div>
      </div>
      {data.tiers.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
          <h3 className="text-sm font-bold mb-2">Pricing Tiers ({data.tiers.length})</h3>
          {data.tiers.map((t: any) => (<div key={t.id} className="py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-3 text-xs"><span className="font-mono">{t.fromUnit} → {t.toUnit ?? '∞'}</span><span className="ml-auto font-mono">KES {t.unitPriceKes}/unit</span>{t.flatFeeKes > 0 && <span className="font-mono text-teal-400">+ KES {t.flatFeeKes}</span>}</div>))}
        </div>
      )}
      <h3 className="text-sm font-bold mb-2">Recent Subscriptions ({data.cycles.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs text-neutral-500"><th className="px-4 py-2">Status</th><th className="px-4 py-2">Period</th><th className="px-4 py-2">Open Inv</th></tr></thead>
          <tbody>
            {data.cycles.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center text-neutral-500 text-xs">No subscriptions yet</td></tr>}
            {data.cycles.map((c: any) => (<tr key={c.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-2"><span className="px-2 py-1 rounded text-xs bg-teal-900/20 text-teal-400">{c.status}</span></td><td className="px-4 py-2 text-xs">{new Date(c.currentPeriodStart).toLocaleDateString('en-GB')} → {new Date(c.currentPeriodEnd).toLocaleDateString('en-GB')}</td><td className="px-4 py-2 font-mono">{c.openInvoices}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}