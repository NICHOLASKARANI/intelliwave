'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus, Send } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function DeviceDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ device: null, telemetry: [], alerts: [], commands: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [metricKey, setMetricKey] = useState('kwh'); const [value, setValue] = useState(''); const [paymentRef, setPaymentRef] = useState('')

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/smart-metering/devices/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function addTelemetry() {
    if (!value) return; setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/smart-metering/telemetry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: params.id, metricKey, value: Number(value), paymentRef: paymentRef.trim() || null }) })
      if (!r.ok) { const j = await r.json(); throw new Error(j.error || 'Failed') }
      setValue(''); setPaymentRef(''); await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  async function issueCommand(cmd: string) {
    setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/smart-metering/commands', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: params.id, commandType: cmd, payload: {} }) })
      if (!r.ok) throw new Error('Failed'); await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-orange-500" /></div>
  if (!data.device) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/smart-metering-iot/devices" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.device.name}</h2><p className="text-sm text-neutral-500">{data.device.deviceType} · {data.device.protocol} · {data.device.status}</p></div>
        <button onClick={() => issueCommand('REBOOT')} disabled={busy} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><Send className="w-4 h-4" /> Reboot</button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-3">Add Telemetry</h3>
        <div className="flex gap-2 flex-wrap">
          <input value={metricKey} onChange={e => setMetricKey(e.target.value)} placeholder="metricKey (kwh/m3/temp)" className="w-32 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <input type="number" step="0.01" value={value} onChange={e => setValue(e.target.value)} placeholder="Value *" className="flex-1 min-w-[100px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <input value={paymentRef} onChange={e => setPaymentRef(e.target.value)} placeholder="M-Pesa ref" className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <button onClick={addTelemetry} disabled={busy || !value} className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
        <div className="mt-3 text-xs text-neutral-500">Ingest token: <code className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 select-all">{data.device.ingestToken || '—'}</code></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Recent Telemetry</h3>
          {data.telemetry.length === 0 ? <div className="text-sm text-neutral-500 py-2">No telemetry</div> : (
            <table className="w-full text-sm">
              <thead className="text-xs text-neutral-500"><tr><th className="text-left py-1">Metric</th><th className="text-left py-1">Value</th><th className="text-left py-1">Cost KES</th><th className="text-left py-1">Payment</th></tr></thead>
              <tbody>
                {data.telemetry.slice(0, 10).map((t: any) => (
                  <tr key={t.id} className="border-t border-neutral-100 dark:border-neutral-800">
                    <td className="py-1 font-mono text-xs">{t.metricKey}</td>
                    <td className="py-1 font-mono">{t.value} {t.unit || ''}</td>
                    <td className="py-1 font-mono">{t.costKes ?? '—'}</td>
                    <td className="py-1 text-xs text-neutral-500">{t.paymentRef || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Recent Commands</h3>
          {data.commands.length === 0 ? <div className="text-sm text-neutral-500 py-2">No commands</div> : data.commands.slice(0, 10).map((c: any) => (
            <div key={c.id} className="py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
              <span className="font-bold">{c.commandType}</span>
              <span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{c.status}</span>
            </div>
          ))}
        </div>
      </div>

      <h3 className="text-sm font-bold mb-3">Open Alerts ({data.alerts.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        {data.alerts.length === 0 ? <div className="text-sm text-neutral-500 py-2">No open alerts</div> : data.alerts.map((a: any) => (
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