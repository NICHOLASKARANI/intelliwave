'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CreditCard, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function PlansPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const j = await authedFetch('/api/wavve-si/gym/plans').then(r => r.json()); setRows(j.plans || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><CreditCard className="w-5 h-5 text-orange-500" /> Membership Plans</h2><p className="text-sm text-neutral-500 mt-1">Pricing tiers and class packs</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/fitness-gym/plans/new')} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-orange-500" /></div>}
        {!loading && rows.length === 0 && <div className="col-span-full py-8 text-center text-neutral-500">No plans</div>}
        {!loading && rows.map(p => (
          <div key={p.id} onClick={() => router.push('/wavve-si/modules/fitness-gym/plans/' + p.id)} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 cursor-pointer hover:shadow-lg transition-all">
            <div className="flex items-center justify-between mb-2"><span className="text-xs px-2 py-0.5 rounded bg-orange-900/20 text-orange-400 font-bold">{p.kind}</span>{!p.isActive && <span className="text-xs text-neutral-500">Inactive</span>}</div>
            <div className="font-bold">{p.name}</div>
            <div className="text-xs text-neutral-500 mt-1">{p.description || '—'}</div>
            <div className="text-sm text-emerald-400 font-mono mt-2">KES {Number(p.priceKes).toFixed(0)} · {p.durationDays}d{p.classCredits > 0 ? ` · ${p.classCredits} credits` : ''}</div>
          </div>
        ))}
      </div>
    </div>
  )
}