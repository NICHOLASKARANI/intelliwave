'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Plus, Loader2, RefreshCw, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function CustomersPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/waste/customers' + (q ? '?q=' + encodeURIComponent(q) : '')); const j = await r.json(); setRows(j.customers || []) }
    catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [q])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-lime-500" /> Waste Customers</h2>
          <p className="text-sm text-neutral-500 mt-1">Waste generators and their accounts</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => router.push('/wavve-si/modules/waste-recycling/customers/new')} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Customer
        </button>
      </div>
      <div className="mb-4 relative">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-500" />
        <input placeholder="Search by name or phone..." value={q} onChange={e => setQ(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Name</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Zone</th><th className="px-4 py-3 text-right">Bins</th><th className="px-4 py-3 text-right">Pending</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No customers yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-neutral-500">{r.phone || '-'}</td>
                <td className="px-4 py-3 text-xs">{r.customerType}</td>
                <td className="px-4 py-3 text-xs">{r.zone || '-'}</td>
                <td className="px-4 py-3 text-right font-mono">{r.activeBins}</td>
                <td className="px-4 py-3 text-right font-mono">{r.pendingCollections}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}