'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Wallet, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function DisbursementsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [status, setStatus] = useState('')
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/social-welfare/disbursements' + (status ? '?status=' + status : '')); const j = await r.json(); setRows(j.disbursements || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  async function markPaid(id: string) {
    const ref = prompt('M-Pesa ref (optional):') || ''
    await authedFetch('/api/wavve-si/social-welfare/disbursements', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'PAID', paymentRef: ref || null }) })
    await load()
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Wallet className="w-5 h-5 text-teal-500" /> Disbursements</h2><p className="text-sm text-neutral-500 mt-1">Payments to beneficiaries</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/social-welfare/disbursements/new')} className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'PENDING', 'PAID', 'FAILED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-teal-600 text-white border-teal-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">No</th><th className="px-4 py-3">Beneficiary</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Ref</th><th className="px-4 py-3">Status</th><th /></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-teal-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No disbursements</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs">{r.disbursementNo}</td><td className="px-4 py-3 font-bold">{r.beneficiaryName || '—'}</td><td className="px-4 py-3 font-mono">KES {Number(r.amountKes).toLocaleString()}</td><td className="px-4 py-3 text-xs">{r.method}</td><td className="px-4 py-3 font-mono text-xs">{r.paymentRef || '—'}</td><td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-800/40">{r.status}</span></td><td className="px-4 py-3 text-right">{r.status === 'PENDING' && <button onClick={() => markPaid(r.id)} className="px-2 py-1 text-xs rounded bg-emerald-600 hover:bg-emerald-700 text-white">Pay</button>}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}