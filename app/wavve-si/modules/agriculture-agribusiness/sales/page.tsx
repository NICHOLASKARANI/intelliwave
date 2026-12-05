'use client'
import { useEffect, useState } from 'react'
import { ShoppingCart, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const PC: Record<string, string> = { PAID: 'bg-green-900/20 text-green-400', PENDING: 'bg-amber-900/20 text-amber-400', PARTIAL: 'bg-sky-900/20 text-sky-400' }
export default function SalesPage() {
  const [rows, setRows] = useState<any[]>([])
  const [farms, setFarms] = useState<any[]>([])
  const [crops, setCrops] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ farmId: '', cropId: '', buyerName: '', buyerPhone: '', quantity: 0, unit: 'kg', pricePerUnitKes: 0, channel: 'MARKET', paymentStatus: 'PAID' })
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const [a, b, c] = await Promise.all([authedFetch('/api/wavve-si/agri/sales').then(r => r.json()), authedFetch('/api/wavve-si/agri/farms').then(r => r.json()), authedFetch('/api/wavve-si/agri/crops').then(r => r.json())]); setRows(a.sales || []); setFarms(b.farms || []); setCrops(c.crops || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function create() {
    if (!form.farmId || !form.buyerName.trim() || !form.quantity || !form.pricePerUnitKes) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/agri/sales', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: form.farmId, cropId: form.cropId || null, buyerName: form.buyerName.trim(), buyerPhone: form.buyerPhone.trim() || null, quantity: form.quantity, unit: form.unit, pricePerUnitKes: form.pricePerUnitKes, channel: form.channel, paymentStatus: form.paymentStatus }) })
      if (r.ok) { setShowForm(false); setForm({ farmId: '', cropId: '', buyerName: '', buyerPhone: '', quantity: 0, unit: 'kg', pricePerUnitKes: 0, channel: 'MARKET', paymentStatus: 'PAID' }); await load() }
    } finally { setPosting(false) }
  }
  const monthTotal = rows.filter(r => new Date(r.soldAt).getMonth() === new Date().getMonth()).reduce((s, r) => s + Number(r.totalKes), 0)
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-lime-500" /> Sales</h2><p className="text-sm text-neutral-500 mt-1">Month: KES {monthTotal.toFixed(0)}</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-lime-800/40 bg-lime-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
            <select value={form.farmId} onChange={e => setForm({...form, farmId: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Farm —</option>{farms.map(f => <option key={f.id} value={f.id}>{f.code} · {f.name}</option>)}</select>
            <select value={form.cropId} onChange={e => setForm({...form, cropId: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Crop —</option>{crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <input placeholder="Buyer name" value={form.buyerName} onChange={e => setForm({...form, buyerName: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Buyer phone" value={form.buyerPhone} onChange={e => setForm({...form, buyerPhone: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Quantity" value={form.quantity} onChange={e => setForm({...form, quantity: parseFloat(e.target.value)||0})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Price/unit (KES)" value={form.pricePerUnitKes} onChange={e => setForm({...form, pricePerUnitKes: parseFloat(e.target.value)||0})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={form.channel} onChange={e => setForm({...form, channel: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['MARKET','WHOLESALE','DIRECT','COOPERATIVE','EXPORT','OTHER'].map(c => <option key={c}>{c}</option>)}</select>
            <select value={form.paymentStatus} onChange={e => setForm({...form, paymentStatus: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['PAID','PENDING','PARTIAL'].map(p => <option key={p}>{p}</option>)}</select>
          </div>
          <button onClick={create} disabled={posting || !form.farmId || !form.buyerName || !form.quantity || !form.pricePerUnitKes} className="px-4 py-2 rounded-lg bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Recording…' : 'Record Sale'}</button>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Farm</th><th className="px-4 py-3">Crop</th><th className="px-4 py-3">Buyer</th><th className="px-4 py-3">Quantity</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Channel</th><th className="px-4 py-3">Payment</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={8} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-neutral-500">No sales</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-xs">{new Date(r.soldAt).toLocaleDateString('en-GB')}</td><td className="px-4 py-3 text-xs">{r.farmName}</td><td className="px-4 py-3 text-xs">{r.cropName || '—'}</td><td className="px-4 py-3 font-bold">{r.buyerName}<div className="text-xs text-neutral-500">{r.buyerPhone || '—'}</div></td><td className="px-4 py-3 font-mono">{Number(r.quantity).toFixed(1)} {r.unit}</td><td className="px-4 py-3 font-mono">KES {Number(r.totalKes).toFixed(0)}</td><td className="px-4 py-3 text-xs">{r.channel}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (PC[r.paymentStatus] || '')}>{r.paymentStatus}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}