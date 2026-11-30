'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClipboardList, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface O { id: string; orderNumber: string; buyerName: string; buyerPhone: string | null; total: string; status: string; paymentStatus: string; createdAt: string }

const SC: Record<string,string> = {
  PENDING: 'bg-amber-900/20 text-amber-400 border-amber-800/40',
  CONFIRMED: 'bg-blue-900/20 text-blue-400 border-blue-800/40',
  SHIPPED: 'bg-purple-900/20 text-purple-400 border-purple-800/40',
  DELIVERED: 'bg-green-900/20 text-green-400 border-green-800/40',
  CANCELLED: 'bg-neutral-900/20 text-neutral-400 border-neutral-800/40',
}

export default function OrdersPage() {
  const router = useRouter()
  const [rows, setRows] = useState<O[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  async function load() {
    setLoading(true)
    try {
      const res = await authedFetch('/api/wavve-si/ecommerce/orders' + (status ? '?status=' + status : ''))
      const j = await res.json(); setRows(j.orders || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><ClipboardList className="w-5 h-5 text-purple-500" /> Orders</h2>
          <p className="text-sm text-neutral-500 mt-1">Customer orders and fulfilment</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
      </div>
      <div className="flex items-center gap-2 mb-4">
        {['', 'PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(s => (
          <button key={s} onClick={() => setStatus(s)}
            className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-purple-600 text-white border-purple-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>
            {s || 'All'}
          </button>
        ))}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50">
            <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Buyer</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-purple-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No orders yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/ecommerce/orders/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-purple-400">{r.orderNumber}</td>
                <td className="px-4 py-3 font-bold">{r.buyerName}</td>
                <td className="px-4 py-3 text-right font-mono">KES {Number(r.total).toFixed(2)}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold border ' + (SC[r.status]||'')}>{r.status}</span></td>
                <td className="px-4 py-3 text-xs">{r.paymentStatus}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{new Date(r.createdAt).toLocaleDateString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}