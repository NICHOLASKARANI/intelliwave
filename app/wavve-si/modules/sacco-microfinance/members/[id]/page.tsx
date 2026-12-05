'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, PiggyBank, Landmark, Coins } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function MemberDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/sacco/members/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { member: m, accounts, loans, shares, dividends, sharesHeld } = data
  const savingsTotal = accounts.reduce((s: number, a: any) => s + Number(a.balanceKes), 0)
  const loanOutstanding = loans.filter((l: any) => ['DISBURSED','REPAYING','DEFAULTED'].includes(l.status)).reduce((s: number, l: any) => s + Number(l.outstandingKes), 0)
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/sacco-microfinance/members" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{m.firstName} {m.lastName}</h2><p className="text-sm text-neutral-500 mt-1">{m.memberNumber} · {m.phone || m.email || '—'} · {m.status}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Stat label="Savings" value={'KES ' + savingsTotal.toFixed(0)} sub={`${accounts.length} accounts`} />
        <Stat label="Loans" value={'KES ' + loanOutstanding.toFixed(0)} sub={`${loans.length} total`} />
        <Stat label="Shares" value={String(sharesHeld)} />
        <Stat label="Dividends" value={String(dividends.length)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title={`Savings Accounts (${accounts.length})`} icon={PiggyBank} color="text-sky-500">
          {accounts.length === 0 ? <Empty /> : accounts.map((a: any) => (<div key={a.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-mono text-sky-400">{a.accountNumber}</span><span className="text-neutral-500">{a.accountType}</span><span className="ml-auto font-mono font-bold">KES {Number(a.balanceKes).toFixed(0)}</span></div><div className="text-neutral-500 mt-0.5">{a.status}</div></div>))}
        </Panel>
        <Panel title={`Loans (${loans.length})`} icon={Landmark} color="text-amber-500">
          {loans.length === 0 ? <Empty /> : loans.map((l: any) => (<div key={l.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-mono text-amber-400">{l.loanNumber}</span><span className="text-neutral-500">{l.product}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{l.status}</span></div><div className="text-neutral-500 mt-0.5">Principal KES {Number(l.principalKes).toFixed(0)} · Outstanding KES {Number(l.outstandingKes).toFixed(0)}</div></div>))}
        </Panel>
      </div>
      <div className="mt-4">
        <Panel title={`Share Transactions (${shares.length})`} icon={Coins} color="text-purple-500">
          {shares.length === 0 ? <Empty /> : shares.slice(0, 10).map((s: any) => (<div key={s.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="text-neutral-500">{new Date(s.transactionAt).toLocaleDateString('en-GB')}</span><span className={s.sharesDelta > 0 ? 'text-green-400' : 'text-red-400'}>{s.sharesDelta > 0 ? '+' : ''}{s.sharesDelta} shares</span><span className="ml-auto font-mono">KES {Number(s.totalKes).toFixed(0)}</span></div></div>))}
        </Panel>
      </div>
    </div>
  )
}
function Stat({ label, value, sub }: any) { return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-lg font-mono font-bold">{value}</div>{sub && <div className="text-xs text-neutral-500 mt-1">{sub}</div>}</div>) }
function Panel({ title, icon: Icon, color, children }: any) { return (<div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Icon className={`w-4 h-4 ${color}`} /> {title}</h3><div>{children}</div></div>) }
function Empty() { return <div className="text-sm text-neutral-500 py-2">None</div> }