'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BedDouble, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const COLORS: Record<string,string> = { ADMITTED: 'bg-amber-900/20 text-amber-400 border-amber-800/40', DISCHARGED: 'bg-green-900/20 text-green-400 border-green-800/40', TRANSFERRED: 'bg-blue-900/20 text-blue-400 border-blue-800/40' }

export default function AdmissionsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/hospital/admissions' + (status ? '?status=' + status : '')); const j = await res.json(); setRows(j.admissions || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><BedDouble className="w-5 h-5 text-emerald-500" /> Admissions</h2><p className="text-sm text-neutral-500 mt-1">Patient admissions and discharges</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/hospital/admissions/new')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Admit</button>
      </div>

      <div className="flex gap-2 mb-4">
        {['', 'ADMITTED', 'DISCHARGED', 'TRANSFERRED'].map(s => (
          <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>
        ))}
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">#</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Ward</th><th className="px-4 py-3">Admitted</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No admissions</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/hospital/admissions/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-emerald-400">{r.admissionNumber}</td>
                <td className="px-4 py-3 font-bold">{r.patientName}</td>
                <td className="px-4 py-3 text-neutral-500">{r.wardName || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{new Date(r.admittedAt).toLocaleDateString('en-GB')}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold border ' + (COLORS[r.status] || '')}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}