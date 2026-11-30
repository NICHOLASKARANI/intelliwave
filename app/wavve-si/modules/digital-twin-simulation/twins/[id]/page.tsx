'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, AlertCircle, Plus, Radio, Save, Trash2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function TwinDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [data, setData] = useState<any>({ twin: null, sensors: [], alerts: [], simulations: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [sensorName, setSensorName] = useState(''); const [sensorUnit, setSensorUnit] = useState('')

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/digital-twin/twins/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function addSensor() {
    if (!sensorName.trim()) return
    setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/digital-twin/twins/' + params.id + '/sensors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: sensorName.trim(), sensorType: 'NUMERIC', unit: sensorUnit.trim() || null }) })
      if (!r.ok) throw new Error('Failed'); setSensorName(''); setSensorUnit(''); await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  async function runSim(scenarioId?: string) {
    setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/digital-twin/simulations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ twinId: params.id, scenarioId }) })
      if (!r.ok) { const j = await r.json(); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/digital-twin-simulation/simulations/' + j.simulation.id)
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-cyan-500" /></div>
  if (!data.twin) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/digital-twin-simulation/twins" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.twin.name}</h2><p className="text-sm text-neutral-500">{data.twin.assetType} · {data.twin.location || '—'} · {data.twin.status}</p></div>
        <button onClick={() => runSim()} disabled={busy} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><Radio className="w-4 h-4" /> Run Baseline Sim</button>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <h3 className="text-sm font-bold mb-3">Sensors ({data.sensors.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-3">
        <div className="flex gap-2 mb-3">
          <input value={sensorName} onChange={e => setSensorName(e.target.value)} placeholder="Sensor name (e.g., Temperature)" className="flex-1 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <input value={sensorUnit} onChange={e => setSensorUnit(e.target.value)} placeholder="Unit (e.g., °C)" className="w-32 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <button onClick={addSensor} disabled={busy} className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
        {data.sensors.length === 0 ? <div className="text-center text-neutral-500 text-sm py-4">No sensors yet</div> : (
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-neutral-500"><tr><th className="text-left py-2">Name</th><th className="text-left py-2">Unit</th><th className="text-left py-2">Last Value</th><th className="text-left py-2">Readings</th><th /></tr></thead>
            <tbody>
              {data.sensors.map((s: any) => (
                <tr key={s.id} className="border-t border-neutral-100 dark:border-neutral-800">
                  <td className="py-2 font-bold">{s.name}</td>
                  <td className="py-2 text-neutral-500">{s.unit || '—'}</td>
                  <td className="py-2 font-mono">{s.lastValue ?? '—'}</td>
                  <td className="py-2 font-mono">{s.readingCount || 0}</td>
                  <td className="py-2 text-right"><Link href={'/wavve-si/modules/digital-twin-simulation/sensors/' + s.id} className="text-xs text-cyan-400 hover:underline">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h3 className="text-sm font-bold mb-3">Recent Simulations ({data.simulations.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900 mb-3">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-2">Status</th><th className="px-4 py-2">Δ%</th><th className="px-4 py-2">Started</th></tr></thead>
          <tbody>
            {data.simulations.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center text-neutral-500 text-xs">No simulations yet</td></tr>}
            {data.simulations.map((m: any) => (
              <tr key={m.id} onClick={() => router.push('/wavve-si/modules/digital-twin-simulation/simulations/' + m.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-2"><span className="px-2 py-1 rounded text-xs bg-emerald-900/20 text-emerald-400">{m.status}</span></td>
                <td className="px-4 py-2 font-mono">{m.summary?.overallDeltaPct ?? 0}%</td>
                <td className="px-4 py-2 text-xs text-neutral-500">{new Date(m.startedAt).toLocaleString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="text-sm font-bold mb-3">Open Alerts ({data.alerts.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        {data.alerts.length === 0 ? <div className="text-center text-neutral-500 text-sm py-2">No open alerts</div> : data.alerts.map((a: any) => (
          <div key={a.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2">
            <span className="px-2 py-1 rounded text-xs font-bold bg-amber-900/20 text-amber-400">{a.severity}</span>
            <div className="flex-1"><div className="font-bold text-sm">{a.title}</div><div className="text-xs text-neutral-500">{a.message}</div></div>
            <div className="text-xs text-neutral-500">{new Date(a.createdAt).toLocaleString('en-GB')}</div>
          </div>
        ))}
      </div>
    </div>
  )
}