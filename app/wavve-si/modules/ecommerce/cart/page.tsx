'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShoppingCart, Loader2, Trash2, RefreshCw, AlertCircle, Minus, Plus, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Item { id: string; productName: string; quantity: number; unitPrice: string; lineTotal: string }

export default function CartPage() {
  const router = useRouter()
  const [items, setItems] = useState<Item[]>([])
  const [subtotal, setSubtotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [buyer, setBuyer] = useState({ buyerName: '', buyerPhone: '', buyerEmail: '', shippingAddress: '', notes: '' })

  async function load() {
    setLoading(true); setError('')
    try {
      const res = await authedFetch('/api/wavve-si/ecommerce/cart')
      const j = await res.json()
      setItems(j.items || []); setSubtotal(j.subtotal || 0)
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  async function updateQty(id: string, quantity: number) {
    if (quantity < 1) return
    await authedFetch('/api/wavve-si/ecommerce/cart/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quantity }) })
    await load()
  }
  async function remove(id: string) {
    await authedFetch('/api/wavve-si/ecommerce/cart/' + id, { method: 'DELETE' })
    await load()
  }
  async function checkout() {
    setChecking(true); setError('')
    try {
      const res = await authedFetch('/api/wavve-si/ecommerce/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buyer),
      })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Checkout failed') }
      const j = await res.json()
      router.push('/wavve-si/modules/ecommerce/orders/' + j.order.id)
    } catch (e: any) { setError(e.message) } finally { setChecking(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-blue-500" /> Cart</h2>
          <p className="text-sm text-neutral-500 mt-1">Items ready for checkout</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <Link href="/wavve-si/modules/ecommerce/products" className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm">+ Add Items</Link>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900 mb-4">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50">
            <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3 text-center">Qty</th>
              <th className="px-4 py-3 text-right">Unit</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">Cart is empty</td></tr>}
            {!loading && items.map(it => (
              <tr key={it.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{it.productName}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-1">
                    <button onClick={() => updateQty(it.id, it.quantity - 1)} className="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700"><Minus className="w-3 h-3" /></button>
                    <span className="w-8 text-center font-mono">{it.quantity}</span>
                    <button onClick={() => updateQty(it.id, it.quantity + 1)} className="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700"><Plus className="w-3 h-3" /></button>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-mono">KES {Number(it.unitPrice).toFixed(2)}</td>
                <td className="px-4 py-3 text-right font-mono">KES {Number(it.lineTotal).toFixed(2)}</td>
                <td className="px-4 py-3 text-right"><button onClick={() => remove(it.id)} className="p-1.5 text-red-400 hover:bg-red-900/20 rounded"><Trash2 className="w-4 h-4" /></button></td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-neutral-50 dark:bg-neutral-800/30">
            <tr><td colSpan={3} className="px-4 py-3 text-right font-bold">Subtotal</td><td className="px-4 py-3 text-right font-mono font-bold">KES {subtotal.toFixed(2)}</td><td></td></tr>
          </tfoot>
        </table>
      </div>

      {items.length > 0 && !showCheckout && (
        <button onClick={() => setShowCheckout(true)} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> Proceed to Checkout</button>
      )}

      {showCheckout && (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
          <h3 className="text-sm font-bold">Checkout Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Buyer name *" value={buyer.buyerName} onChange={e => setBuyer({...buyer, buyerName: e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Phone" value={buyer.buyerPhone} onChange={e => setBuyer({...buyer, buyerPhone: e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Email" value={buyer.buyerEmail} onChange={e => setBuyer({...buyer, buyerEmail: e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Shipping address" value={buyer.shippingAddress} onChange={e => setBuyer({...buyer, shippingAddress: e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <textarea placeholder="Notes" value={buyer.notes} onChange={e => setBuyer({...buyer, notes: e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          <div className="flex gap-3">
            <button onClick={checkout} disabled={checking || !buyer.buyerName.trim()} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Place Order
            </button>
            <button onClick={() => setShowCheckout(false)} className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}