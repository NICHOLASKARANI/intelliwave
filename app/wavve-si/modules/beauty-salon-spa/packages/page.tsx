'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Package, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function PackagesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const j = await authedFetch('/api/wavve-si/salon/packages').then(r => r.json()); setRows(j.packages || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Package className="w-5 h-5 text-pink-500" /> Packages</h2><p className="text-sm text-neutral-500 mt-1">Bundled services and prepaid plans</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/beauty-salon-spa/packages/new')} className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-pink-500" /></div>}
        {!loading && rows.length === 0 && <div className="col-span-full py-8 text-center text-neutral-500">No packages</div>}
        {!loading && rows.map(p => (
          <div key={p.id} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="flex items-center justify-between mb-2"><span className="font-bold">{p.name}</span>{p.isActive ? <span className="text-xs px-2 py-0.5 rounded bg-green-900/20 text-green-400">Active</span> : <span className="text-xs px-2 py-0.5 rounded bg-neutral-800/40 text-neutral-400">Inactive</span>}</div>
            <div className="text-xs text-neutral-500 mb-2">{p.description || '—'}</div>
            <div className="text-xs text-neutral-400">KES {Number(p.priceKes).toFixed(0)} · {p.validityDays}d validity</div>
            <div className="mt-3 space-y-1">
              {(p.items || []).map((it: any, i: number) => (
                <div key={i} className="text-xs flex items-center gap-2"><span className="text-neutral-500">×{it.quantity}</span><span>{it.serviceName}</span></div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}