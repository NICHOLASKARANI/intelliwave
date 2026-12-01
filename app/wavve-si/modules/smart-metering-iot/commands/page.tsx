'use client'
import { useEffect, useState } from 'react'
import { Send, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function CommandsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [status, setStatus] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/smart-metering/commands' + (status ? '?status=' + status : '')); const j = await r.json(); setRows(j.commands || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  async function updateStatus(id: string, newStatus: string) {
    await authedFetch('/api/wavve-si/smart-metering/commands', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: newStatus }) })
    await load()
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Send className="w-5 h-5 text-emerald-500" /> Commands</h2><p className="text-sm text-neutral-500 mt-1">Remote operations issued to devices</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'PENDING', 'SENT', 'ACKED', 'FAILED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Device</th><th className="px-4 py-3">Command</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Issued</th><th /></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No commands</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-2 font-bold">{r.deviceName || '—'}</td>
                <td className="px-4 py-2 font-mono text-xs">{r.commandType}</td>
                <td className="px-4 py-2"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td>
                <td className="px-4 py-2 text-xs text-neutral-500">{new Date(r.issuedAt).toLocaleString('en-GB')}</td>
                <td className="px-4 py-2 text-right">
                  {r.status === 'PENDING' && <button onClick={() => updateStatus(r.id, 'SENT')} className="px-2 py-1 text-xs rounded bg-blue-600 hover:bg-blue-700 text-white">Mark Sent</button>}
                  {r.status === 'SENT' && <button onClick={() => updateStatus(r.id, 'ACKED')} className="px-2 py-1 text-xs rounded bg-emerald-600 hover:bg-emerald-700 text-white">Ack</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}