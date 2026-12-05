'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PiggyBank, Users, Landmark, Coins, Loader2, Plus, HeartHandshake } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SaccoDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { authedFetch('/api/wavve-si/sacco/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false)) }, [])
  const cards = [
    { label: 'Active Members', value: s?.membersActive ?? 'Ã¢â‚¬â€', sub: `${s?.membersTotal ?? 0} total`, icon: Users, href: '/wavve-si/modules/sacco-microfinance/members', color: 'text-emerald-400' },
    { label: 'Total Savings', value: s?.savingsTotalKes != null ? 'KES ' + Number(s.savingsTotalKes).toFixed(0) : 'Ã¢â‚¬â€', sub: 'across all accounts', icon: PiggyBank, href: '/wavve-si/modules/sacco-microfinance/savings', color: 'text-sky-400' },
    { label: 'Active Loans', value: s?.activeLoansCount ?? 'Ã¢â‚¬â€', sub: 'KES ' + (s?.loansOutstandingKes != null ? Number(s.loansOutstandingKes).toFixed(0) : 0) + ' outstanding', icon: Landmark, href: '/wavve-si/modules/sacco-microfinance/loans', color: 'text-amber-400' },
    { label: 'Shares Outstanding', value: s?.sharesOutstandingCount ?? 'Ã¢â‚¬â€', sub: 'KES ' + (s?.dividendsPaidThisYearKes != null ? Number(s.dividendsPaidThisYearKes).toFixed(0) : 0) + ' dividends this year', icon: Coins, href: '/wavve-si/modules/sacco-microfinance/shares', color: 'text-purple-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => { const Icon = c.icon; return (
          <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
            <Icon className={`w-6 h-6 ${c.color} mb-3`} />
            <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
            <div className="text-2xl font-bold font-mono">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : c.value}</div>
            <div className="text-[10px] text-neutral-500 mt-1">{c.sub}</div>
          </Link>
        )})}
      </div>
      {s?.loansDefaultedCount > 0 && (
        <div className="rounded-2xl border border-red-800/40 bg-red-900/10 p-4 mb-6">
          <div className="text-sm font-bold text-red-400 flex items-center gap-2"><HeartHandshake className="w-4 h-4" /> {s.loansDefaultedCount} loans in default</div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><PiggyBank className="w-5 h-5 text-emerald-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/sacco-microfinance/members/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Add Member</div>
            <div className="text-xs text-neutral-500 mt-1">Register new SACCO member</div>
          </Link>
          <Link href="/wavve-si/modules/sacco-microfinance/loans/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">New Loan</div>
            <div className="text-xs text-neutral-500 mt-1">Create loan application</div>
          </Link>
          <Link href="/wavve-si/modules/sacco-microfinance/templates" className="p-4 rounded-xl bg-sky-900/10 border border-sky-800/30 hover:bg-sky-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Standard, Microfinance, Emergency, Development</div>
          </Link>
        </div>
      </div>
    </div>
  )
}