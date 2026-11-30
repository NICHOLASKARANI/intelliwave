'use client'
import { useEffect, useState } from 'react'
import { ShieldAlert, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Log { id: string; productName: string; quantity: number; action: string; patientName: string | null; dispensedBy: string | null; loggedAt: string }

export default function ControlledLogPage() {
  const [logs, setLogs] = useState<Log[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true); setError('')
    try {
      const res = await authedFetch('/api/wavve-si/pharmacy/controlled-log')
      if (!res.ok) throw new Error('Failed to load')
      const j = await res.json(); setLogs(j.logs || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }

  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-amber-500" /> Controlled Drug Register</h2>
          <p className="text-sm text-neutral-500 mt-1">Audit trail for narcotics and controlled substances</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50">
            <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
              <th className="px-4 py-3">Drug</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Dispensed By</th>
              <th className="px-4 py-3">When</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && logs.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No controlled drug entries yet</td></tr>}
            {!loading && logs.map(l => (
              <tr key={l.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{l.productName}</td>
                <td className="px-4 py-3 font-mono">{l.quantity}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-amber-900/20 text-amber-400">{l.action}</span></td>
                <td className="px-4 py-3 text-neutral-500">{l.patientName || '—'}</td>
                <td className="px-4 py-3 text-neutral-500">{l.dispensedBy || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{new Date(l.loggedAt).toLocaleString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}