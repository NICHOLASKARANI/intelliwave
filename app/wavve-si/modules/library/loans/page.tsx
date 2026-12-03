'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeftRight, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const COLORS: Record<string,string> = { BORROWED: 'bg-blue-900/20 text-blue-400 border-blue-800/40', OVERDUE: 'bg-red-900/20 text-red-400 border-red-800/40', RETURNED: 'bg-green-900/20 text-green-400 border-green-800/40' }

export default function LoansPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/library/loans' + (status ? '?status=' + status : '')); const j = await res.json(); setRows(j.loans || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ArrowLeftRight className="w-5 h-5 text-blue-500" /> Circulation</h2><p className="text-sm text-neutral-500 mt-1">Borrowed books and returns</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/library/loans/new')} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Issue Loan</button>
      </div>

      <div className="flex gap-2 mb-4">
        {['', 'BORROWED', 'OVERDUE', 'RETURNED'].map(s => (
          <button key={s} onClick={() => setStatus(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>
        ))}
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Book</th><th className="px-4 py-3">Member</th><th className="px-4 py-3">Borrowed</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Fine</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No loans</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/library/loans/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3"><p className="font-bold">{r.bookTitle}</p><p className="text-xs text-neutral-500">{r.bookAuthor}</p></td>
                <td className="px-4 py-3 text-neutral-500">{r.memberName}</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.borrowedAt).toLocaleDateString('en-GB')}</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.dueAt).toLocaleDateString('en-GB')}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold border ' + (COLORS[r.status] || '')}>{r.status}</span></td>
                <td className="px-4 py-3 font-mono text-xs">{r.fineAmount ? `KES ${Number(r.fineAmount).toFixed(2)}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}