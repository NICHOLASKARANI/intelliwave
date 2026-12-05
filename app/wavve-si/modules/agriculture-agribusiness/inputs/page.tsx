'use client'
import { useEffect, useState } from 'react'
import { Package, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function InputsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [farms, setFarms] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ farmId: '', type: 'SEED', itemName: '', quantity: 0, unit: 'kg', unitCostKes: 0, supplier: '' })
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const [a, b] = await Promise.all([authedFetch('/api/wavve-si/agri/inputs').then(r => r.json()), authedFetch('/api/wavve-si/agri/farms').then(r => r.json())]); setRows(a.inputs || []); setFarms(b.farms || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function create() {
    if (!form.farmId || !form.itemName.trim() || !form.quantity) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/agri/inputs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: form.farmId, type: form.type, itemName: form.itemName.trim(), quantity: form.quantity, unit: form.unit, unitCostKes: form.unitCostKes, supplier: form.supplier.trim() || null }) })
      if (r.ok) { setShowForm(false); setForm({ farmId: '', type: 'SEED', itemName: '', quantity: 0, unit: 'kg', unitCostKes: 0, supplier: '' }); await load() }
    } finally { setPosting(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Package className="w-5 h-5 text-lime-500" /> Inputs</h2><p className="text-sm text-neutral-500 mt-1">Seeds, fertilizer, chemicals, feed</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-lime-800/40 bg-lime-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
            <select value={form.farmId} onChange={e => setForm({...form, farmId: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Farm —</option>{farms.map(f => <option key={f.id} value={f.id}>{f.code} · {f.name}</option>)}</select>
            <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['SEED','FERTILIZER','PESTICIDE','HERBICIDE','FEED','EQUIPMENT','OTHER'].map(t => <option key={t}>{t}</option>)}</select>
            <input placeholder="Item name" value={form.itemName} onChange={e => setForm({...form, itemName: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Quantity" value={form.quantity} onChange={e => setForm({...form, quantity: parseFloat(e.target.value)||0})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Unit cost (KES)" value={form.unitCostKes} onChange={e => setForm({...form, unitCostKes: parseFloat(e.target.value)||0})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Supplier" value={form.supplier} onChange={e => setForm({...form, supplier: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <button onClick={create} disabled={posting || !form.farmId || !form.itemName || !form.quantity} className="px-4 py-2 rounded-lg bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Recording…' : 'Record Input'}</button>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Farm</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Item</th><th className="px-4 py-3">Quantity</th><th className="px-4 py-3">Total</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No inputs</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-xs">{new Date(r.purchasedAt).toLocaleDateString('en-GB')}</td><td className="px-4 py-3 text-xs">{r.farmName}</td><td className="px-4 py-3 text-xs">{r.type}</td><td className="px-4 py-3 font-bold">{r.itemName}</td><td className="px-4 py-3 font-mono">{Number(r.quantity).toFixed(1)} {r.unit}</td><td className="px-4 py-3 font-mono">KES {Number(r.totalKes).toFixed(0)}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}