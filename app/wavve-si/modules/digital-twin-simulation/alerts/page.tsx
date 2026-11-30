'use client'
import { useEffect, useState } from 'react'
import { Bell, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AlertsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [ack, setAck] = useState('false')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/digital-twin/alerts?acknowledged=' + ack); const j = await r.json(); setRows(j.alerts || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [ack])
  async function acknowledge(id: string) {
    await authedFetch('/api/wavve-si/digital-twin/alerts', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    await load()
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Bell className="w-5 h-5 text-amber-500" /> Alerts</h2><p className="text-sm text-neutral-500 mt-1">Threshold breaches and events</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['false','true'].map(s => <button key={s} onClick={() => setAck(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (ack === s ? 'bg-amber-600 text-white border-amber-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s === 'false' ? 'Open' : 'Acknowledged'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Severity</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Twin</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">When</th><th /></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" /> {ack === 'false' ? 'No open alerts' : 'None acknowledged'}</td></tr>}
            {!loading && rows.map(a => (
              <tr key={a.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-2"><span className="px-2 py-1 rounded text-xs font-bold bg-amber-900/20 text-amber-400">{a.severity}</span></td>
                <td className="px-4 py-2 font-bold">{a.title}<div className="text-xs text-neutral-500">{a.message}</div></td>
                <td className="px-4 py-2 text-neutral-500">{a.twinName || '—'}</td>
                <td className="px-4 py-2 font-mono">{a.value ?? '—'}</td>
                <td className="px-4 py-2 text-xs text-neutral-500">{new Date(a.createdAt).toLocaleString('en-GB')}</td>
                <td className="px-4 py-2 text-right">{ack === 'false' && <button onClick={() => acknowledge(a.id)} className="px-2 py-1 text-xs rounded bg-emerald-600 hover:bg-emerald-700 text-white">Ack</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}