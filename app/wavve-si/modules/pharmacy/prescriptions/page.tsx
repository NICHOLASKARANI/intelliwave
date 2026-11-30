'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ClipboardList, Plus, Loader2, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Rx { id: string; prescriptionNumber: string; patientName: string; doctorName: string | null; status: string; createdAt: string }

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-900/20 text-amber-400 border-amber-800/40',
  DISPENSED: 'bg-green-900/20 text-green-400 border-green-800/40',
  CANCELLED: 'bg-neutral-900/20 text-neutral-400 border-neutral-800/40',
}

export default function PrescriptionsListPage() {
  const router = useRouter()
  const [rows, setRows] = useState<Rx[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  async function load() {
    setLoading(true); setError('')
    try {
      const url = '/api/wavve-si/pharmacy/prescriptions' + (status ? '?status=' + status : '')
      const res = await authedFetch(url)
      if (!res.ok) throw new Error('Failed to load')
      const j = await res.json()
      setRows(j.prescriptions || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }

  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><ClipboardList className="w-5 h-5 text-emerald-500" /> Prescriptions</h2>
          <p className="text-sm text-neutral-500 mt-1">Patient prescriptions and dispensing</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => router.push('/wavve-si/modules/pharmacy/prescriptions/new')}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New
        </button>
      </div>

      <div className="flex items-center gap-2 mb-4">
        {['', 'PENDING', 'DISPENSED', 'CANCELLED'].map(s => (
          <button key={s} onClick={() => setStatus(s)}
            className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50">
            <tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
              <th className="px-4 py-3">Rx #</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No prescriptions yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/pharmacy/prescriptions/' + r.id)}
                className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-emerald-400">{r.prescriptionNumber}</td>
                <td className="px-4 py-3 font-bold">{r.patientName}</td>
                <td className="px-4 py-3 text-neutral-500">{r.doctorName || '—'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold border ' + (STATUS_COLORS[r.status] || '')}>{r.status}</span></td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{new Date(r.createdAt).toLocaleDateString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}