'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClipboardList, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function RequestsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [status, setStatus] = useState('')
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/blood-bank/requests' + (status ? '?status=' + status : '')); const j = await r.json(); setRows(j.requests || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ClipboardList className="w-5 h-5 text-amber-500" /> Requests</h2><p className="text-sm text-neutral-500 mt-1">Blood requests</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/blood-bank/requests/new')} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {['', 'PENDING', 'APPROVED', 'FULFILLED', 'CANCELLED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-amber-600 text-white border-amber-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">No</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Blood Type</th><th className="px-4 py-3">Units</th><th className="px-4 py-3">Urgency</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No requests</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs">{r.requestNo}</td><td className="px-4 py-3 font-bold">{r.patientName}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded bg-red-900/20 text-red-400 font-mono text-xs">{r.bloodType}</span></td><td className="px-4 py-3 font-mono">{r.unitsRequested}</td><td className="px-4 py-3 text-xs">{r.urgency}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}