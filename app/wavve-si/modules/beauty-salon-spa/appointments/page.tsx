'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, Plus, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SC: Record<string, string> = {
  BOOKED: 'bg-neutral-900/20 text-neutral-400 border-neutral-800/40',
  CONFIRMED: 'bg-sky-900/20 text-sky-400 border-sky-800/40',
  IN_PROGRESS: 'bg-purple-900/20 text-purple-400 border-purple-800/40',
  COMPLETED: 'bg-green-900/20 text-green-400 border-green-800/40',
  CANCELLED: 'bg-red-900/20 text-red-400 border-red-800/40',
  NO_SHOW: 'bg-amber-900/20 text-amber-400 border-amber-800/40',
}

export default function AppointmentsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const url = '/api/wavve-si/salon/appointments' + (status ? '?status=' + status : '')
      const r = await authedFetch(url)
      if (!r.ok) throw new Error('Failed')
      const j = await r.json(); setRows(j.appointments || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Calendar className="w-5 h-5 text-pink-500" /> Appointments</h2><p className="text-sm text-neutral-500 mt-1">All bookings, past and upcoming</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/beauty-salon-spa/appointments/new')} className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Book</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'BOOKED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-pink-600 text-white border-pink-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">When</th><th className="px-4 py-3">Client</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">Staff</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-pink-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No appointments yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/beauty-salon-spa/appointments/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 text-xs">{new Date(r.startAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}</td>
                <td className="px-4 py-3 font-bold">{r.clientName} <div className="text-xs text-neutral-500">{r.clientPhone || '—'}</div></td>
                <td className="px-4 py-3">{r.serviceName}</td>
                <td className="px-4 py-3 text-neutral-500">{r.staffName || '—'}</td>
                <td className="px-4 py-3 font-mono">KES {Number(r.priceKes).toFixed(0)}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold border ' + (SC[r.status] || '')}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}