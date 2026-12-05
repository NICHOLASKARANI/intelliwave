'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Fuel, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function FuelPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [totalCost, setTotalCost] = useState(0)

  async function load() {
    setLoading(true)
    try {
      const res = await authedFetch('/api/wavve-si/fleet/fuel')
      const j = await res.json()
      const list = j.fuelLogs || []
      setRows(list)
      setTotalCost(list.reduce((s: number, r: any) => s + Number(r.totalCost || 0), 0))
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Fuel className="w-5 h-5 text-amber-500" /> Fuel Logs</h2><p className="text-sm text-neutral-500 mt-1">{rows.length} entries · KES {totalCost.toLocaleString()} total</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/fleet/fuel/new')} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Log Fuel</button>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Vehicle</th><th className="px-4 py-3">Liters</th><th className="px-4 py-3">Cost/L</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Odometer</th><th className="px-4 py-3">When</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No fuel logs yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs text-amber-400">{r.vehicleReg || '—'}</td>
                <td className="px-4 py-3 font-mono">{Number(r.litersFilled).toFixed(1)}L</td>
                <td className="px-4 py-3 font-mono text-xs">{r.costPerLiter ? r.currency + ' ' + Number(r.costPerLiter).toFixed(2) : '—'}</td>
                <td className="px-4 py-3 font-mono">{r.currency} {Number(r.totalCost).toLocaleString()}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.odometerAtFillKm || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{new Date(r.filledAt).toLocaleDateString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}