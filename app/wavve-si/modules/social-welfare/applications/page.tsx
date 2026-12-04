'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ApplicationsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [status, setStatus] = useState('')
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/social-welfare/applications' + (status ? '?status=' + status : '')); const j = await r.json(); setRows(j.applications || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  async function approve(id: string) { await authedFetch('/api/wavve-si/social-welfare/applications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'APPROVED' }) }); await load() }
  async function reject(id: string) { await authedFetch('/api/wavve-si/social-welfare/applications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'REJECTED', rejectionReason: 'Rejected via UI' }) }); await load() }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><FileText className="w-5 h-5 text-amber-500" /> Applications</h2><p className="text-sm text-neutral-500 mt-1">Welfare applications</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/social-welfare/applications/new')} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'PENDING', 'REVIEW', 'APPROVED', 'REJECTED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-amber-600 text-white border-amber-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">No</th><th className="px-4 py-3">Program</th><th className="px-4 py-3">Beneficiary</th><th className="px-4 py-3">Status</th><th /></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No applications</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs">{r.applicationNo}</td><td className="px-4 py-3 text-sm">{r.programName || '—'}</td><td className="px-4 py-3 font-bold">{r.beneficiaryName || '—'}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td><td className="px-4 py-3 text-right">{r.status === 'PENDING' && <div className="flex gap-1 justify-end"><button onClick={() => approve(r.id)} className="px-2 py-1 text-xs rounded bg-emerald-600 hover:bg-emerald-700 text-white">Approve</button><button onClick={() => reject(r.id)} className="px-2 py-1 text-xs rounded bg-red-600 hover:bg-red-700 text-white">Reject</button></div>}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}