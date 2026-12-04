'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DollarSign, FileText, BadgeCheck, Store, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function MuniDashboard() {
  const [stats, setStats] = useState({ rates: 0, assessments: 0, permits: 0, fees: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/municipal-revenue/rates').then(r => r.json()),
      authedFetch('/api/wavve-si/municipal-revenue/assessments?status=OPEN').then(r => r.json()),
      authedFetch('/api/wavve-si/municipal-revenue/permits?status=ACTIVE').then(r => r.json()),
      authedFetch('/api/wavve-si/municipal-revenue/market-fees?status=OPEN').then(r => r.json()),
    ]).then(([rt, a, p, f]) => {
      setStats({ rates: (rt.rates || []).length, assessments: (a.assessments || []).length, permits: (p.permits || []).length, fees: (f.fees || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Rates', value: stats.rates, icon: DollarSign, href: '/wavve-si/modules/municipal-revenue/rates', color: 'text-green-400' },
    { label: 'Open Assessments', value: stats.assessments, icon: FileText, href: '/wavve-si/modules/municipal-revenue/assessments', color: 'text-amber-400' },
    { label: 'Active Permits', value: stats.permits, icon: BadgeCheck, href: '/wavve-si/modules/municipal-revenue/permits', color: 'text-emerald-400' },
    { label: 'Open Market Fees', value: stats.fees, icon: Store, href: '/wavve-si/modules/municipal-revenue/market-fees', color: 'text-blue-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-green-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/municipal-revenue/assessments/new" className="p-4 rounded-xl bg-green-900/10 border border-green-800/30 hover:bg-green-900/20 transition-colors"><div className="font-bold text-sm">New Assessment</div><div className="text-xs text-neutral-500 mt-1">Issue a property rate bill</div></Link>
          <Link href="/wavve-si/modules/municipal-revenue/permits/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors"><div className="font-bold text-sm">Issue Permit</div><div className="text-xs text-neutral-500 mt-1">Business or liquor permit</div></Link>
          <Link href="/wavve-si/modules/municipal-revenue/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors"><div className="font-bold text-sm">Browse Templates</div><div className="text-xs text-neutral-500 mt-1">Property, Permit, Market, Parking</div></Link>
        </div>
      </div>
    </div>
  )
}