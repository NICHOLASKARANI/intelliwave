'use client'
import { useEffect, useState } from 'react'
import { Box, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function BinsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ customerId: '', code: '', size: 'STANDARD', wasteType: 'GENERAL', notes: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/waste/bins').then(r=>r.json()),
        authedFetch('/api/wavve-si/waste/customers').then(r=>r.json()),
      ])
      setRows(a.bins || []); setCustomers(b.customers || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.customerId || !f.code.trim()) { setError('Customer and code required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/waste/bins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ customerId: '', code: '', size: 'STANDARD', wasteType: 'GENERAL', notes: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Box className="w-5 h-5 text-lime-500" /> Waste Bins</h2>
          <p className="text-sm text-neutral-500 mt-1">Bins assigned to customers</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Assign Bin
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <select value={f.customerId} onChange={e=>setF({...f, customerId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Customer -</option>
            {customers.map((c:any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input placeholder="Code (e.g. BIN-001) *" value={f.code} onChange={e=>setF({...f, code:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.size} onChange={e=>setF({...f, size:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="SMALL">Small</option><option value="STANDARD">Standard</option><option value="LARGE">Large</option><option value="INDUSTRIAL">Industrial</option>
            </select>
            <select value={f.wasteType} onChange={e=>setF({...f, wasteType:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="GENERAL">General</option><option value="RECYCLABLE">Recyclable</option><option value="ORGANIC">Organic</option><option value="HAZARDOUS">Hazardous</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Assign
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Code</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Size</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No bins assigned yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs font-bold">{r.code}</td>
                <td className="px-4 py-3">{r.customerName}</td>
                <td className="px-4 py-3 text-xs">{r.size}</td>
                <td className="px-4 py-3 text-xs">{r.wasteType}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-lime-900/20 text-lime-400">{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}