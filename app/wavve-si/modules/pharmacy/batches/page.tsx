'use client'
import { useEffect, useState } from 'react'
import { Package, Loader2, RefreshCw, AlertCircle, AlertTriangle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function BatchesPage() {
  const [batches, setBatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true); setError('')
    try {
      const res = await authedFetch('/api/wavve-si/pharmacy/batches')
      const j = await res.json()
      if (j.warning) setError(j.warning)
      setBatches(j.batches || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }

  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  function daysUntilExpiry(d: string | null) {
    if (!d) return null
    return Math.floor((new Date(d).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Package className="w-5 h-5 text-blue-500" /> Batches & Expiry</h2>
          <p className="text-sm text-neutral-500 mt-1">Track stock batches and expiring medications</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-amber-900/20 border border-amber-800/40 text-amber-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50">
            <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
              <th className="px-4 py-3">Batch #</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Expiry</th>
              <th className="px-4 py-3">Days Left</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></td></tr>}
            {!loading && batches.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-neutral-500">No batches tracked</td></tr>}
            {!loading && batches.map((b, i) => {
              const days = daysUntilExpiry(b.expiryDate)
              return (
                <tr key={b.id || i} className="border-t border-neutral-100 dark:border-neutral-800">
                  <td className="px-4 py-3 font-mono text-xs">{b.batchNumber || b.id?.slice(0, 8) || '—'}</td>
                  <td className="px-4 py-3">{b.productName || b.name || '—'}</td>
                  <td className="px-4 py-3 text-neutral-500">{b.expiryDate ? new Date(b.expiryDate).toLocaleDateString('en-GB') : '—'}</td>
                  <td className="px-4 py-3">
                    {days === null ? '—' : days < 0 ? <span className="text-red-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Expired</span> :
                     days < 30 ? <span className="text-amber-400">{days}d (soon)</span> :
                     <span className="text-green-400">{days}d</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}