'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Scissors, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ServicesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [cat, setCat] = useState('')
  async function load() {
    setLoading(true)
    try { const url = '/api/wavve-si/salon/services' + (cat ? '?category=' + cat : ''); const j = await authedFetch(url).then(r => r.json()); setRows(j.services || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [cat])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Scissors className="w-5 h-5 text-pink-500" /> Services</h2><p className="text-sm text-neutral-500 mt-1">Menu of available services</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/beauty-salon-spa/services/new')} className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Add</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'HAIR', 'SPA', 'NAILS', 'MASSAGE', 'FACIAL', 'MAKEUP'].map(c => <button key={c} onClick={() => setCat(c)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (cat === c ? 'bg-pink-600 text-white border-pink-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{c || 'All'}</button>)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-pink-500" /></div>}
        {!loading && rows.length === 0 && <div className="col-span-full py-8 text-center text-neutral-500">No services</div>}
        {!loading && rows.map(s => (
          <div key={s.id} onClick={() => router.push('/wavve-si/modules/beauty-salon-spa/services/' + s.id)} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 cursor-pointer hover:shadow-lg transition-all">
            <div className="flex items-center justify-between mb-2"><span className="text-xs px-2 py-0.5 rounded bg-pink-900/20 text-pink-400 font-bold">{s.category}</span>{!s.isActive && <span className="text-xs px-2 py-0.5 rounded bg-neutral-800/40 text-neutral-400">Inactive</span>}</div>
            <div className="font-bold">{s.name}</div>
            <div className="text-xs text-neutral-500 mt-1">{s.description || '—'}</div>
            <div className="text-xs text-neutral-400 mt-2">KES {Number(s.priceKes).toFixed(0)} · {s.durationMinutes}m</div>
          </div>
        ))}
      </div>
    </div>
  )
}