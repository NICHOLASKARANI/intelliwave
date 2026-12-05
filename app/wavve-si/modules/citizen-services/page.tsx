'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FileCheck, Inbox, Clock, CheckCircle2, AlertTriangle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function CitizenServicesDashboard() {
  const [stats, setStats] = useState({ pending: 0, inReview: 0, approved: 0, overdue: 0, total: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authedFetch('/api/wavve-si/citizen-services/kpis').then(r => r.json()).then(setStats).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Pending', value: stats.pending, icon: Inbox, href: '/wavve-si/modules/citizen-services/cases?status=PENDING', color: 'text-amber-400' },
    { label: 'In Review', value: stats.inReview, icon: Clock, href: '/wavve-si/modules/citizen-services/cases?status=IN_REVIEW', color: 'text-blue-400' },
    { label: 'Approved', value: stats.approved, icon: CheckCircle2, href: '/wavve-si/modules/citizen-services/cases?status=APPROVED', color: 'text-green-400' },
    { label: 'Overdue', value: stats.overdue, icon: AlertTriangle, href: '/wavve-si/modules/citizen-services/cases', color: 'text-red-400' },
    { label: 'Total Cases', value: stats.total, icon: FileCheck, href: '/wavve-si/modules/citizen-services/cases', color: 'text-slate-400' },
  ]

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
              <Icon className={`w-6 h-6 ${c.color} mb-3`} />
              <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
              <div className="text-2xl font-bold font-mono">{loading ? '…' : c.value}</div>
            </Link>
          )
        })}
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><FileCheck className="w-5 h-5 text-slate-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Link href="/wavve-si/modules/citizen-services/cases/new" className="p-4 rounded-xl bg-slate-900/10 border border-slate-800/30 hover:bg-slate-900/20 transition-colors">
            <div className="font-bold text-sm">Open New Case</div><div className="text-xs text-neutral-500 mt-1">Register a citizen application</div>
          </Link>
          <Link href="/wavve-si/modules/citizen-services/cases" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Browse All Cases</div><div className="text-xs text-neutral-500 mt-1">View, filter, assign</div>
          </Link>
        </div>
      </div>
    </div>
  )
}