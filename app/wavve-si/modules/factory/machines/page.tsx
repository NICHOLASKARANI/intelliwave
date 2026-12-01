'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Cog, Plus, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SC: Record<string, string> = { ACTIVE: 'bg-green-900/20 text-green-400 border-green-800/40', IDLE: 'bg-neutral-900/20 text-neutral-400 border-neutral-800/40', MAINTENANCE: 'bg-amber-900/20 text-amber-400 border-amber-800/40', FAULT: 'bg-red-900/20 text-red-400 border-red-800/40', RETIRED: 'bg-neutral-900/20 text-neutral-500 border-neutral-800/40' }

export default function MachinesPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const url = '/api/wavve-si/factory/machines' + (status ? '?status=' + status : '')
      const r = await authedFetch(url)
      if (!r.ok) throw new Error('Failed')
      const j = await r.json(); setRows(j.machines || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Cog className="w-5 h-5 text-sky-500" /> Machines</h2><p className="text-sm text-neutral-500 mt-1">Equipment registry and health status</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/factory/machines/new')} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'ACTIVE', 'IDLE', 'MAINTENANCE', 'FAULT'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-sky-600 text-white border-sky-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Health</th><th className="px-4 py-3">Next Maint.</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-sky-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No machines registered</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/factory/machines/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-sky-400">{r.code}</td>
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-neutral-500">{r.type}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold border ' + (SC[r.status] || '')}>{r.status}</span></td>
                <td className="px-4 py-3 font-mono">{r.healthScore}%</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.nextMaintenanceAt ? new Date(r.nextMaintenanceAt).toLocaleDateString('en-GB') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}