'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Layers, Users, Receipt, AlertTriangle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function BillingDashboard() {
  const [stats, setStats] = useState({ plans: 0, cycles: 0, openInvoices: 0, dunning: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/recurring-revenue/plans').then(r => r.json()),
      authedFetch('/api/wavve-si/recurring-revenue/cycles?status=ACTIVE').then(r => r.json()),
      authedFetch('/api/wavve-si/recurring-revenue/invoices?status=OPEN').then(r => r.json()),
      authedFetch('/api/wavve-si/recurring-revenue/dunning').then(r => r.json()),
    ]).then(([p, c, i, d]) => {
      setStats({ plans: (p.plans || []).length, cycles: (c.cycles || []).length, openInvoices: (i.invoices || []).length, dunning: (d.attempts || []).filter((x: any) => x.status === 'PENDING').length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Plans', value: stats.plans, icon: Layers, href: '/wavve-si/modules/subscription-recurring-revenue/plans', color: 'text-teal-400' },
    { label: 'Active Subscriptions', value: stats.cycles, icon: Users, href: '/wavve-si/modules/subscription-recurring-revenue/cycles', color: 'text-emerald-400' },
    { label: 'Open Invoices', value: stats.openInvoices, icon: Receipt, href: '/wavve-si/modules/subscription-recurring-revenue/invoices', color: 'text-amber-400' },
    { label: 'Pending Dunning', value: stats.dunning, icon: AlertTriangle, href: '/wavve-si/modules/subscription-recurring-revenue/dunning', color: 'text-red-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => { const Icon = c.icon; return (
          <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
            <Icon className={`w-6 h-6 ${c.color} mb-3`} />
            <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
            <div className="text-2xl font-bold font-mono">{loading ? '…' : c.value}</div>
          </Link>
        )})}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-teal-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/subscription-recurring-revenue/plans/new" className="p-4 rounded-xl bg-teal-900/10 border border-teal-800/30 hover:bg-teal-900/20 transition-colors">
            <div className="font-bold text-sm">New Plan</div><div className="text-xs text-neutral-500 mt-1">Define pricing tiers</div>
          </Link>
          <Link href="/wavve-si/modules/subscription-recurring-revenue/cycles/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">New Subscription</div><div className="text-xs text-neutral-500 mt-1">Subscribe a customer</div>
          </Link>
          <Link href="/wavve-si/modules/subscription-recurring-revenue/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Browse Templates</div><div className="text-xs text-neutral-500 mt-1">SaaS Starter, Growth, Enterprise</div>
          </Link>
        </div>
      </div>
    </div>
  )
}