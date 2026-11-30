'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const NEXT: Record<string,string> = { PENDING: 'CONFIRMED', CONFIRMED: 'SHIPPED', SHIPPED: 'DELIVERED' }
const LABEL: Record<string,string> = { CONFIRMED: 'Confirm', SHIPPED: 'Ship', DELIVERED: 'Mark Delivered' }

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const res = await authedFetch('/api/wavve-si/ecommerce/orders/' + params.id)
      if (!res.ok) throw new Error('Not found')
      const j = await res.json(); setOrder(j.order); setItems(j.items || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus(newStatus: string) {
    setBusy(true)
    try {
      const res = await authedFetch('/api/wavve-si/ecommerce/orders/' + params.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error('Update failed')
      await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-purple-500" /></div>
  if (error || !order) return (
    <div>
      <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
      <Link href="/wavve-si/modules/ecommerce/orders" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link>
    </div>
  )

  const next = NEXT[order.status]

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/ecommerce/orders" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1">
          <h2 className="text-xl font-bold">{order.orderNumber}</h2>
          <p className="text-sm text-neutral-500 mt-1">{order.buyerName} · {order.status}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <Info label="Buyer Phone" value={order.buyerPhone || '—'} />
        <Info label="Buyer Email" value={order.buyerEmail || '—'} />
        <Info label="Shipping Address" value={order.shippingAddress || '—'} />
        <Info label="Payment" value={`${order.paymentStatus}${order.paymentMethod ? ' via ' + order.paymentMethod : ''}`} />
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4">
        <h3 className="text-sm font-bold mb-3">Items</h3>
        <table className="w-full text-sm">
          <thead className="text-xs uppercase text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
            <tr><th className="text-left py-2">Product</th><th className="text-right py-2">Qty</th><th className="text-right py-2">Unit</th><th className="text-right py-2">Total</th></tr>
          </thead>
          <tbody>
            {items.map(it => (
              <tr key={it.id} className="border-b border-neutral-100 dark:border-neutral-800/50">
                <td className="py-2">{it.productName}</td>
                <td className="py-2 text-right font-mono">{it.quantity}</td>
                <td className="py-2 text-right font-mono">KES {Number(it.unitPrice).toFixed(2)}</td>
                <td className="py-2 text-right font-mono">KES {Number(it.lineTotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td colSpan={3} className="pt-3 text-right text-neutral-500 text-xs">Subtotal</td><td className="pt-3 text-right font-mono">KES {Number(order.subtotal).toFixed(2)}</td></tr>
            <tr><td colSpan={3} className="text-right text-neutral-500 text-xs">Tax</td><td className="text-right font-mono">KES {Number(order.taxAmount).toFixed(2)}</td></tr>
            <tr><td colSpan={3} className="text-right text-neutral-500 text-xs">Delivery</td><td className="text-right font-mono">KES {Number(order.deliveryFee).toFixed(2)}</td></tr>
            <tr><td colSpan={3} className="pt-2 text-right font-bold">Total</td><td className="pt-2 text-right font-mono font-bold">KES {Number(order.total).toFixed(2)}</td></tr>
          </tfoot>
        </table>
      </div>
      {next && (
        <button onClick={() => changeStatus(next)} disabled={busy} className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} {LABEL[next]}
        </button>
      )}
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <div className="text-xs uppercase text-neutral-500 font-bold mb-1">{label}</div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  )
}