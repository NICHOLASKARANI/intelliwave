'use client'
import { useEffect, useState } from 'react'
import { Thermometer, Loader2, RefreshCw, AlertTriangle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function ColdChainPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [f, setF] = useState({ productName: '', batchNumber: '', location: '', temperatureC: '', minAllowedC: '2', maxAllowedC: '8', notes: '' })

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/medical-supplies/cold-chain'); const j = await res.json(); setLogs(j.logs || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  async function save() {
    if (!f.productName || !f.temperatureC) return
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/medical-supplies/cold-chain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, temperatureC: parseFloat(f.temperatureC), minAllowedC: f.minAllowedC ? parseFloat(f.minAllowedC) : null, maxAllowedC: f.maxAllowedC ? parseFloat(f.maxAllowedC) : null }) })
      if (res.ok) { setF({ productName: '', batchNumber: '', location: '', temperatureC: '', minAllowedC: '2', maxAllowedC: '8', notes: '' }); setShowForm(false); await load() }
    } catch {} finally { setSaving(false) }
  }

  const outOfRange = logs.filter(l => !l.isWithinRange).length

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Thermometer className="w-5 h-5 text-blue-500" /> Cold-Chain Monitoring</h2><p className="text-sm text-neutral-500 mt-1">{logs.length} readings · {outOfRange} out of range</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2"><Thermometer className="w-4 h-4" /> Log Reading</button>
      </div>

      {showForm && <div className="mb-4 p-4 rounded-xl border border-blue-800/40 bg-blue-900/10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
          <input placeholder="Product *" value={f.productName} onChange={e => setF({...f, productName: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Batch #" value={f.batchNumber} onChange={e => setF({...f, batchNumber: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Location" value={f.location} onChange={e => setF({...f, location: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input type="number" step="0.1" placeholder="Temp °C *" value={f.temperatureC} onChange={e => setF({...f, temperatureC: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input type="number" step="0.1" placeholder="Min °C" value={f.minAllowedC} onChange={e => setF({...f, minAllowedC: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input type="number" step="0.1" placeholder="Max °C" value={f.maxAllowedC} onChange={e => setF({...f, maxAllowedC: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <button onClick={save} disabled={saving || !f.productName || !f.temperatureC} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold disabled:opacity-50">{saving ? 'Saving...' : 'Log Reading'}</button>
        </div>
      </div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Product</th><th className="px-4 py-3">Batch</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Temp</th><th className="px-4 py-3">Range</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">When</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></td></tr>}
            {!loading && logs.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No readings yet</td></tr>}
            {!loading && logs.map((l: any) => (
              <tr key={l.id} className={'border-t border-neutral-100 dark:border-neutral-800 ' + (!l.isWithinRange ? 'bg-red-900/5' : '')}>
                <td className="px-4 py-3 font-bold">{l.productName}</td>
                <td className="px-4 py-3 text-xs font-mono">{l.batchNumber || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{l.location || '—'}</td>
                <td className="px-4 py-3 font-mono">{Number(l.temperatureC).toFixed(1)}°C</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{l.minAllowedC || '—'} / {l.maxAllowedC || '—'}</td>
                <td className="px-4 py-3">{l.isWithinRange ? <span className="text-green-400 text-xs">✓ In range</span> : <span className="text-red-400 text-xs flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Out</span>}</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{new Date(l.recordedAt).toLocaleString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}