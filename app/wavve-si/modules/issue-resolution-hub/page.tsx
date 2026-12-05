'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Ticket, ListChecks, ShieldAlert, CheckCircle2, Clock, Loader2, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function IssuesDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { authedFetch('/api/wavve-si/issues/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false)) }, [])
  const cards = [
    { label: 'Open Tickets', value: s?.openTickets ?? '—', sub: `${s?.urgentTickets ?? 0} urgent`, icon: ListChecks, href: '/wavve-si/modules/issue-resolution-hub/tickets', color: 'text-red-400' },
    { label: 'SLA Breached', value: s?.slaBreached ?? '—', sub: 'past due', icon: ShieldAlert, href: '/wavve-si/modules/issue-resolution-hub/sla', color: 'text-amber-400' },
    { label: 'Resolved (Month)', value: s?.resolvedThisMonth ?? '—', sub: 'closed tickets', icon: CheckCircle2, href: '/wavve-si/modules/issue-resolution-hub/tickets?status=RESOLVED', color: 'text-emerald-400' },
    { label: 'Avg Resolution', value: s?.avgResolutionHours != null ? s.avgResolutionHours + 'h' : '—', sub: 'all time', icon: Clock, href: '/wavve-si/modules/issue-resolution-hub/stats', color: 'text-sky-400' },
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
      {s?.byModuleSource && s.byModuleSource.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 mb-6">
          <h2 className="text-sm font-bold mb-3">Open Tickets by Module</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {s.byModuleSource.map((m: any) => (
              <div key={m.moduleSource} className="p-3 rounded-xl bg-red-900/10 border border-red-800/30">
                <div className="text-xs text-neutral-500 uppercase">{m.moduleSource}</div>
                <div className="text-xl font-mono font-bold text-red-400">{m.total}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Ticket className="w-5 h-5 text-red-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/issue-resolution-hub/tickets/new" className="p-4 rounded-xl bg-red-900/10 border border-red-800/30 hover:bg-red-900/20 transition-colors">
            <div className="font-bold text-sm">New Ticket</div>
            <div className="text-xs text-neutral-500 mt-1">Log a complaint or incident</div>
          </Link>
          <Link href="/wavve-si/modules/issue-resolution-hub/categories/new" className="p-4 rounded-xl bg-sky-900/10 border border-sky-800/30 hover:bg-sky-900/20 transition-colors">
            <div className="font-bold text-sm">New Category</div>
            <div className="text-xs text-neutral-500 mt-1">Define SLA-bound category</div>
          </Link>
          <Link href="/wavve-si/modules/issue-resolution-hub/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Complaint, Incident, Request, Enquiry</div>
          </Link>
        </div>
      </div>
    </div>
  )
}