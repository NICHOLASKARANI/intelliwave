'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Award, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { ACTIVE: 'bg-green-900/20 text-green-400', EXPIRED: 'bg-neutral-800/40 text-neutral-400', CANCELLED: 'bg-red-900/20 text-red-400', FROZEN: 'bg-amber-900/20 text-amber-400', PENDING: 'bg-sky-900/20 text-sky-400' }
export default function MembershipsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  async function load() {
    setLoading(true)
    try { const url = '/api/wavve-si/gym/memberships' + (status ? '?status=' + status : ''); const j = await authedFetch(url).then(r => r.json()); setRows(j.memberships || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Award className="w-5 h-5 text-orange-500" /> Memberships</h2><p className="text-sm text-neutral-500 mt-1">Active and past memberships</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/fitness-gym/memberships/new')} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'ACTIVE', 'EXPIRED', 'FROZEN', 'CANCELLED', 'PENDING'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-orange-600 text-white border-orange-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Member</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Credits</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-orange-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No memberships</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/fitness-gym/members/' + r.memberId)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-bold">{r.memberName}</td><td className="px-4 py-3 text-xs">{r.planName}</td><td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.startAt).toLocaleDateString('en-GB')} → {new Date(r.endAt).toLocaleDateString('en-GB')}</td><td className="px-4 py-3 font-mono text-xs">{r.creditsRemaining}</td><td className="px-4 py-3 text-xs">{r.paymentStatus}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}