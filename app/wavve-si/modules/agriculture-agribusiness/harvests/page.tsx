'use client'
import { useEffect, useState } from 'react'
import { Wheat, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function HarvestsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [farms, setFarms] = useState<any[]>([])
  const [crops, setCrops] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ farmId: '', cropId: '', quantity: 0, unit: 'kg', qualityGrade: 'A', revenueKes: 0, notes: '' })
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const [a, b, c] = await Promise.all([authedFetch('/api/wavve-si/agri/harvests').then(r => r.json()), authedFetch('/api/wavve-si/agri/farms').then(r => r.json()), authedFetch('/api/wavve-si/agri/crops').then(r => r.json())]); setRows(a.harvests || []); setFarms(b.farms || []); setCrops(c.crops || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function create() {
    if (!form.farmId || !form.quantity) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/agri/harvests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: form.farmId, cropId: form.cropId || null, quantity: form.quantity, unit: form.unit, qualityGrade: form.qualityGrade, revenueKes: form.revenueKes || null, notes: form.notes.trim() || null }) })
      if (r.ok) { setShowForm(false); setForm({ farmId: '', cropId: '', quantity: 0, unit: 'kg', qualityGrade: 'A', revenueKes: 0, notes: '' }); await load() }
    } finally { setPosting(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Wheat className="w-5 h-5 text-lime-500" /> Harvests</h2><p className="text-sm text-neutral-500 mt-1">All harvest records</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-lime-800/40 bg-lime-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
            <select value={form.farmId} onChange={e => setForm({...form, farmId: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Farm —</option>{farms.map(f => <option key={f.id} value={f.id}>{f.code} · {f.name}</option>)}</select>
            <select value={form.cropId} onChange={e => setForm({...form, cropId: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Crop —</option>{crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <input type="number" placeholder="Quantity" value={form.quantity} onChange={e => setForm({...form, quantity: parseFloat(e.target.value)||0})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={form.qualityGrade} onChange={e => setForm({...form, qualityGrade: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['A','B','C','REJECT'].map(g => <option key={g}>{g}</option>)}</select>
            <input type="number" placeholder="Revenue (KES)" value={form.revenueKes} onChange={e => setForm({...form, revenueKes: parseFloat(e.target.value)||0})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <button onClick={create} disabled={posting || !form.farmId || !form.quantity} className="px-4 py-2 rounded-lg bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Recording…' : 'Record Harvest'}</button>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Date</th><th className="px-4 py-3">Farm</th><th className="px-4 py-3">Crop</th><th className="px-4 py-3">Quantity</th><th className="px-4 py-3">Grade</th><th className="px-4 py-3">Revenue</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No harvests</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-xs">{new Date(r.harvestedAt).toLocaleDateString('en-GB')}</td><td className="px-4 py-3 text-xs">{r.farmName}</td><td className="px-4 py-3 font-bold">{r.cropName || '—'}</td><td className="px-4 py-3 font-mono">{Number(r.quantity).toFixed(1)} {r.unit}</td><td className="px-4 py-3 text-xs">{r.qualityGrade}</td><td className="px-4 py-3 font-mono">{r.revenueKes ? 'KES ' + Number(r.revenueKes).toFixed(0) : '—'}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}