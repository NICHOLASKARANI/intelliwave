'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Landmark, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { PENDING: 'bg-neutral-800/40 text-neutral-400', APPROVED: 'bg-sky-900/20 text-sky-400', DISBURSED: 'bg-amber-900/20 text-amber-400', REPAYING: 'bg-green-900/20 text-green-400', PAID: 'bg-emerald-900/20 text-emerald-400', DEFAULTED: 'bg-red-900/20 text-red-400', WRITTEN_OFF: 'bg-neutral-800/40 text-neutral-500' }
export default function LoansPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  async function load() {
    setLoading(true)
    try { const url = '/api/wavve-si/sacco/loans' + (status ? '?status=' + status : ''); const j = await authedFetch(url).then(r => r.json()); setRows(j.loans || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Landmark className="w-5 h-5 text-emerald-500" /> Loans</h2><p className="text-sm text-neutral-500 mt-1">All loan applications and disbursements</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/sacco-microfinance/loans/new')} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'PENDING', 'APPROVED', 'DISBURSED', 'REPAYING', 'PAID', 'DEFAULTED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Loan #</th><th className="px-4 py-3">Member</th><th className="px-4 py-3">Product</th><th className="px-4 py-3">Principal</th><th className="px-4 py-3">Outstanding</th><th className="px-4 py-3">Repayments</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No loans</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/sacco-microfinance/loans/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-mono text-xs text-emerald-400">{r.loanNumber}</td><td className="px-4 py-3 font-bold">{r.firstName} {r.lastName}<div className="text-xs text-neutral-500 font-mono">{r.memberNumber}</div></td><td className="px-4 py-3 text-xs">{r.product}</td><td className="px-4 py-3 font-mono text-xs">KES {Number(r.principalKes).toFixed(0)}</td><td className="px-4 py-3 font-mono text-xs">KES {Number(r.outstandingKes).toFixed(0)}</td><td className="px-4 py-3 font-mono">{r.repaymentCount}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}