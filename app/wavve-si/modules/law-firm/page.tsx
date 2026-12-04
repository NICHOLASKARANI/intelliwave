'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Scale, Users, FolderOpen, ListChecks, Calendar, DollarSign, Loader2, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function LawDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { authedFetch('/api/wavve-si/law/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false)) }, [])
  const cards = [
    { label: 'Open Matters', value: s?.openMatters ?? '—', sub: `${s?.matters ?? 0} total · ${s?.clients ?? 0} clients`, icon: FolderOpen, href: '/wavve-si/modules/law-firm/matters', color: 'text-emerald-400' },
    { label: 'Open Tasks', value: s?.tasksOpen ?? '—', sub: 'pending work', icon: ListChecks, href: '/wavve-si/modules/law-firm/tasks', color: 'text-amber-400' },
    { label: 'Court Dates', value: s?.courtDatesUpcoming ?? '—', sub: 'upcoming', icon: Calendar, href: '/wavve-si/modules/law-firm/court-dates', color: 'text-red-400' },
    { label: 'Unbilled Time', value: s?.unbilledTimeKes != null ? 'KES ' + Number(s.unbilledTimeKes).toFixed(0) : '—', sub: 'ready to invoice', icon: DollarSign, href: '/wavve-si/modules/law-firm/time-entries', color: 'text-sky-400' },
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <div className="text-xs uppercase font-bold text-neutral-500 mb-1">Billed This Month</div>
          <div className="text-xl font-mono font-bold text-emerald-400">{loading ? '…' : (s?.billedTimeThisMonthKes != null ? 'KES ' + Number(s.billedTimeThisMonthKes).toFixed(0) : '—')}</div>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <div className="text-xs uppercase font-bold text-neutral-500 mb-1">Outstanding Invoices</div>
          <div className="text-xl font-mono font-bold text-amber-400">{loading ? '…' : (s?.outstandingInvoicesKes != null ? 'KES ' + Number(s.outstandingInvoicesKes).toFixed(0) : '—')}</div>
        </div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Scale className="w-5 h-5 text-slate-400" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/law-firm/clients/new" className="p-4 rounded-xl bg-slate-900/20 border border-slate-700/40 hover:bg-slate-800/30 transition-colors">
            <div className="font-bold text-sm">New Client</div>
            <div className="text-xs text-neutral-500 mt-1">Register a client</div>
          </Link>
          <Link href="/wavve-si/modules/law-firm/matters/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">New Matter</div>
            <div className="text-xs text-neutral-500 mt-1">Open a case/matter</div>
          </Link>
          <Link href="/wavve-si/modules/law-firm/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Litigation, Corporate, Conveyancing</div>
          </Link>
        </div>
      </div>
    </div>
  )
}