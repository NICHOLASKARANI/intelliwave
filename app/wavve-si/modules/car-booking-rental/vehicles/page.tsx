'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Car, Plus, Loader2, RefreshCw, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SC: Record<string, string> = { AVAILABLE: 'bg-green-900/20 text-green-400 border-green-800/40', RENTED: 'bg-cyan-900/20 text-cyan-400 border-cyan-800/40', RESERVED: 'bg-amber-900/20 text-amber-400 border-amber-800/40', MAINTENANCE: 'bg-orange-900/20 text-orange-400 border-orange-800/40', RETIRED: 'bg-neutral-900/20 text-neutral-500 border-neutral-800/40' }

export default function VehiclesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      if (q) params.set('q', q)
      const j = await authedFetch('/api/wavve-si/rental/vehicles?' + params.toString()).then(r => r.json())
      setRows(j.vehicles || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Car className="w-5 h-5 text-cyan-500" /> Vehicles</h2><p className="text-sm text-neutral-500 mt-1">Fleet registry and availability</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/car-booking-rental/vehicles/new')} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Add</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        <div className="flex-1 relative min-w-[200px]"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" /><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search by reg, make, model…" className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        {['', 'AVAILABLE', 'RENTED', 'RESERVED', 'MAINTENANCE', 'RETIRED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Reg</th><th className="px-4 py-3">Vehicle</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Rate/Day</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-cyan-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No vehicles yet</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/car-booking-rental/vehicles/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-mono text-xs text-cyan-400">{r.registration}</td><td className="px-4 py-3 font-bold">{r.make} {r.model} {r.year ? `(${r.year})` : ''}</td><td className="px-4 py-3 text-xs">{r.category}</td><td className="px-4 py-3 font-mono">KES {Number(r.dailyRateKes).toFixed(0)}</td><td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold border ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}