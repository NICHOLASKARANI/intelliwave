'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SensorDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ sensor: null, readings: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [value, setValue] = useState(''); const [paymentRef, setPaymentRef] = useState(''); const [costKes, setCostKes] = useState('')

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/digital-twin/sensors/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function addReading() {
    if (!value) return
    setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/digital-twin/readings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sensorId: params.id, value: Number(value), paymentRef: paymentRef.trim() || null, costKes: costKes ? Number(costKes) : null }) })
      if (!r.ok) { const j = await r.json(); throw new Error(j.error || 'Failed') }
      setValue(''); setPaymentRef(''); setCostKes(''); await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-cyan-500" /></div>
  if (!data.sensor) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href={'/wavve-si/modules/digital-twin-simulation/twins/' + data.sensor.twinId} className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.sensor.name}</h2><p className="text-sm text-neutral-500">{data.sensor.sensorType} · {data.sensor.unit || '—'} · {data.sensor.status}</p></div>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-3">Add Reading</h3>
        <div className="flex gap-2 flex-wrap">
          <input type="number" step="0.01" value={value} onChange={e => setValue(e.target.value)} placeholder="Value *" className="flex-1 min-w-[100px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <input value={paymentRef} onChange={e => setPaymentRef(e.target.value)} placeholder="M-Pesa ref (optional)" className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <input type="number" step="0.01" value={costKes} onChange={e => setCostKes(e.target.value)} placeholder="Cost KES" className="w-32 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <button onClick={addReading} disabled={busy || !value} className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
        <div className="mt-3 text-xs text-neutral-500">Webhook token: <code className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 select-all">{data.sensor.ingestToken || '—'}</code></div>
      </div>

      <h3 className="text-sm font-bold mb-3">Recent Readings ({data.readings.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-2">Value</th><th className="px-4 py-2">Source</th><th className="px-4 py-2">Payment Ref</th><th className="px-4 py-2">Cost KES</th><th className="px-4 py-2">Recorded</th></tr></thead>
          <tbody>
            {data.readings.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500 text-xs">No readings yet</td></tr>}
            {data.readings.map((r: any) => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-2 font-mono">{r.value}</td>
                <td className="px-4 py-2 text-xs">{r.source}</td>
                <td className="px-4 py-2 text-xs font-mono text-neutral-500">{r.paymentRef || '—'}</td>
                <td className="px-4 py-2 text-xs font-mono">{r.costKes ?? '—'}</td>
                <td className="px-4 py-2 text-xs text-neutral-500">{new Date(r.recordedAt).toLocaleString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}