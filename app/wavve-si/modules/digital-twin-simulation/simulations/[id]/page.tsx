'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SimulationDetailPage({ params }: { params: { id: string } }) {
  const [sim, setSim] = useState<any>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/digital-twin/simulations?twinId=').then(r => r.json()).then(j => {
      const found = (j.simulations || []).find((x: any) => x.id === params.id)
      if (!found) { setError('Not found'); } else { setSim(found) }
    }).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (error || !sim) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>

  const delta = Array.isArray(sim.delta) ? sim.delta : []
  const sum = sim.summary || {}

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/digital-twin-simulation/simulations" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">Simulation {sim.twinName}</h2><p className="text-sm text-neutral-500">{sim.scenarioName || 'Baseline'} · {sim.status}</p></div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Sensors" value={sum.sensorCount || 0} />
        <Stat label="Baseline sum" value={sum.baselineSum ?? 0} />
        <Stat label="Simulated sum" value={sum.simulatedSum ?? 0} />
        <Stat label="Overall Δ" value={(sum.overallDeltaPct ?? 0) + '%'} accent />
      </div>
      <h3 className="text-sm font-bold mb-3">Per-sensor delta ({delta.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Sensor</th><th className="px-4 py-3">Baseline</th><th className="px-4 py-3">Simulated</th><th className="px-4 py-3">Δ</th><th className="px-4 py-3">Δ%</th></tr></thead>
          <tbody>
            {delta.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500 text-xs">No sensor baseline data — add readings first</td></tr>}
            {delta.map((d: any) => (
              <tr key={d.sensorId} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-2 font-bold">{d.sensorName} <span className="text-xs text-neutral-500">{d.unit || ''}</span></td>
                <td className="px-4 py-2 font-mono">{d.baseline}</td>
                <td className="px-4 py-2 font-mono">{d.simulated}</td>
                <td className={'px-4 py-2 font-mono ' + (d.change > 0 ? 'text-emerald-400' : d.change < 0 ? 'text-red-400' : '')}>{d.change.toFixed(2)}</td>
                <td className={'px-4 py-2 font-mono ' + (d.pct > 0 ? 'text-emerald-400' : d.pct < 0 ? 'text-red-400' : '')}>{d.pct.toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sim.costDeltaKes != null && <div className="mt-4 rounded-xl border border-amber-800/40 bg-amber-900/10 p-3 text-sm"><span className="font-bold text-amber-400">Cost Δ:</span> KES {sim.costDeltaKes}</div>}
    </div>
  )
}
function Stat({ label, value, accent }: { label: string; value: any; accent?: boolean }) {
  return <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase text-neutral-500 mb-1">{label}</div><div className={'text-lg font-bold font-mono ' + (accent ? 'text-emerald-400' : '')}>{value}</div></div>
}