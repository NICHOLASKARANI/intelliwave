'use client'
import { useEffect, useState } from 'react'
import { Truck, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function CollectionsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [routes, setRoutes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ customerId: '', routeId: '', scheduledDate: '', wasteType: 'GENERAL', notes: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b, c] = await Promise.all([
        authedFetch('/api/wavve-si/waste/collections').then(r=>r.json()),
        authedFetch('/api/wavve-si/waste/customers').then(r=>r.json()),
        authedFetch('/api/wavve-si/waste/routes').then(r=>r.json()),
      ])
      setRows(a.collections || []); setCustomers(b.customers || []); setRoutes(c.routes || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.customerId || !f.scheduledDate) { setError('Customer and date required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/waste/collections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ customerId: '', routeId: '', scheduledDate: '', wasteType: 'GENERAL', notes: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function markStatus(id: string, status: string) {
    try { await authedFetch('/api/wavve-si/waste/collections', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Truck className="w-5 h-5 text-lime-500" /> Collections</h2>
          <p className="text-sm text-neutral-500 mt-1">Scheduled and completed pickups</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Schedule Collection
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={f.customerId} onChange={e=>setF({...f, customerId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">- Select Customer -</option>
              {customers.map((c:any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={f.routeId} onChange={e=>setF({...f, routeId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">- No route -</option>
              {routes.map((r:any) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <input type="datetime-local" value={f.scheduledDate} onChange={e=>setF({...f, scheduledDate:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.wasteType} onChange={e=>setF({...f, wasteType:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="GENERAL">General</option><option value="RECYCLABLE">Recyclable</option><option value="ORGANIC">Organic</option><option value="HAZARDOUS">Hazardous</option><option value="EWASTE">E-Waste</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Schedule
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Customer</th><th className="px-4 py-3">Route</th><th className="px-4 py-3">Scheduled</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Weight</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No collections yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.customerName}</td>
                <td className="px-4 py-3 text-xs">{r.routeName || '-'}</td>
                <td className="px-4 py-3 text-xs">{new Date(r.scheduledDate).toLocaleDateString('en-GB')}</td>
                <td className="px-4 py-3 text-xs">{r.wasteType}</td>
                <td className="px-4 py-3 text-xs">{r.weightKg ? r.weightKg + ' kg' : '-'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.status === 'COLLECTED' ? 'bg-green-900/20 text-green-400' : r.status === 'SCHEDULED' ? 'bg-amber-900/20 text-amber-400' : 'bg-neutral-900/20 text-neutral-400')}>{r.status}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'SCHEDULED' && <button onClick={() => markStatus(r.id, 'COLLECTED')} className="text-xs text-green-400 hover:underline">Mark Collected</button>}
                  {r.status === 'SCHEDULED' && <button onClick={() => markStatus(r.id, 'MISSED')} className="text-xs text-red-400 hover:underline ml-2">Missed</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}