'use client'
import { useEffect, useState } from 'react'
import { HeartHandshake, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { ACTIVE: 'bg-green-900/20 text-green-400', RELEASED: 'bg-sky-900/20 text-sky-400', CALLED_UP: 'bg-red-900/20 text-red-400' }
export default function GuarantorsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); try { const j = await authedFetch('/api/wavve-si/sacco/guarantors').then(r => r.json()); setRows(j.guarantors || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><HeartHandshake className="w-5 h-5 text-emerald-500" /> Guarantors</h2><p className="text-sm text-neutral-500 mt-1">Loan guarantee registry</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Guarantor</th><th className="px-4 py-3">Loan</th><th className="px-4 py-3">Borrower</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No guarantors</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{r.firstName} {r.lastName}<div className="text-xs text-neutral-500 font-mono">{r.memberNumber}</div></td><td className="px-4 py-3 font-mono text-xs text-emerald-400">{r.loanNumber}</td><td className="px-4 py-3 text-xs">{r.borrowerFirstName} {r.borrowerLastName}</td><td className="px-4 py-3 font-mono">KES {Number(r.amountKes).toFixed(0)}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (SC[r.status] || '')}>{r.status}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}