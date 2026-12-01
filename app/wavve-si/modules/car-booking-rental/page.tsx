'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Car, Calendar, Users, DollarSign, Loader2, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function RentalDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/rental/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Fleet', value: s?.vehicles ?? '—', sub: `${s?.rented ?? 0} rented`, icon: Car, href: '/wavve-si/modules/car-booking-rental/vehicles', color: 'text-cyan-400' },
    { label: 'Reservations Today', value: s?.reservationsToday ?? '—', sub: `${s?.reservationsWeek ?? 0} this week`, icon: Calendar, href: '/wavve-si/modules/car-booking-rental/reservations', color: 'text-pink-400' },
    { label: 'Customers', value: s?.customers ?? '—', sub: 'in directory', icon: Users, href: '/wavve-si/modules/car-booking-rental/customers', color: 'text-indigo-400' },
    { label: 'Revenue (Month)', value: s?.revenueMonthKes != null ? 'KES ' + Number(s.revenueMonthKes).toFixed(0) : '—', sub: 'returned reservations', icon: DollarSign, href: '/wavve-si/modules/car-booking-rental/reservations?status=RETURNED', color: 'text-emerald-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-cyan-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/car-booking-rental/reservations/new" className="p-4 rounded-xl bg-cyan-900/10 border border-cyan-800/30 hover:bg-cyan-900/20 transition-colors">
            <div className="font-bold text-sm">New Reservation</div>
            <div className="text-xs text-neutral-500 mt-1">Book a vehicle</div>
          </Link>
          <Link href="/wavve-si/modules/car-booking-rental/vehicles/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">Add Vehicle</div>
            <div className="text-xs text-neutral-500 mt-1">Expand the fleet</div>
          </Link>
          <Link href="/wavve-si/modules/car-booking-rental/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">City, Safari, Luxury, Van</div>
          </Link>
        </div>
      </div>
    </div>
  )
}