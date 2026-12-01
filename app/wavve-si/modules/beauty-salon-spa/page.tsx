'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Sparkles, Calendar, Users, Scissors, Package, DollarSign, Loader2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SalonDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/salon/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Appointments Today', value: s?.appointmentsToday ?? '—', sub: `${s?.appointmentsWeek ?? 0} this week`, icon: Calendar, href: '/wavve-si/modules/beauty-salon-spa/appointments', color: 'text-pink-400' },
    { label: 'Clients', value: s?.clients ?? '—', sub: 'in directory', icon: Users, href: '/wavve-si/modules/beauty-salon-spa/clients', color: 'text-indigo-400' },
    { label: 'Active Services', value: s?.activeServices ?? '—', sub: `${s?.activeStaff ?? 0} staff`, icon: Scissors, href: '/wavve-si/modules/beauty-salon-spa/services', color: 'text-purple-400' },
    { label: 'Revenue (Month)', value: s?.revenueMonthKes != null ? 'KES ' + Number(s.revenueMonthKes).toFixed(0) : '—', sub: 'completed appointments', icon: DollarSign, href: '/wavve-si/modules/beauty-salon-spa/appointments?status=COMPLETED', color: 'text-emerald-400' },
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
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Sparkles className="w-5 h-5 text-pink-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/beauty-salon-spa/appointments/new" className="p-4 rounded-xl bg-pink-900/10 border border-pink-800/30 hover:bg-pink-900/20 transition-colors">
            <div className="font-bold text-sm">Book Appointment</div>
            <div className="text-xs text-neutral-500 mt-1">Schedule a client visit</div>
          </Link>
          <Link href="/wavve-si/modules/beauty-salon-spa/clients/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">Add Client</div>
            <div className="text-xs text-neutral-500 mt-1">Register a new client</div>
          </Link>
          <Link href="/wavve-si/modules/beauty-salon-spa/packages/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Create Package</div>
            <div className="text-xs text-neutral-500 mt-1">Bundle services</div>
          </Link>
        </div>
      </div>
    </div>
  )
}