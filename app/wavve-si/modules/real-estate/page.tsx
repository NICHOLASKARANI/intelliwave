'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Home, Building2, FileText, DollarSign, Wrench } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function RealEstateDashboard() {
  const [stats, setStats] = useState({ properties: 0, listings: 0, activeLeases: 0, pendingRent: 0, openMaintenance: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authedFetch('/api/wavve-si/real-estate/kpis').then(r => r.json()).then(setStats).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Properties', value: stats.properties, icon: Building2, href: '/wavve-si/modules/real-estate/properties', color: 'text-orange-400' },
    { label: 'Active Listings', value: stats.listings, icon: Home, href: '/wavve-si/modules/real-estate/listings', color: 'text-blue-400' },
    { label: 'Active Leases', value: stats.activeLeases, icon: FileText, href: '/wavve-si/modules/real-estate/leases', color: 'text-emerald-400' },
    { label: 'Pending Rent', value: stats.pendingRent, icon: DollarSign, href: '/wavve-si/modules/real-estate/rent', color: 'text-amber-400' },
    { label: 'Open Maintenance', value: stats.openMaintenance, icon: Wrench, href: '/wavve-si/modules/real-estate/maintenance', color: 'text-red-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Building2 className="w-5 h-5 text-orange-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/wavve-si/modules/real-estate/properties/new" className="p-4 rounded-xl bg-orange-900/10 border border-orange-800/30 hover:bg-orange-900/20 transition-colors">
            <div className="font-bold text-sm">Add Property</div><div className="text-xs text-neutral-500 mt-1">Register new property</div>
          </Link>
          <Link href="/wavve-si/modules/real-estate/listings/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Create Listing</div><div className="text-xs text-neutral-500 mt-1">Market a property</div>
          </Link>
          <Link href="/wavve-si/modules/real-estate/leases/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">New Lease</div><div className="text-xs text-neutral-500 mt-1">Sign a lease</div>
          </Link>
          <Link href="/wavve-si/modules/real-estate/maintenance/new" className="p-4 rounded-xl bg-red-900/10 border border-red-800/30 hover:bg-red-900/20 transition-colors">
            <div className="font-bold text-sm">Report Issue</div><div className="text-xs text-neutral-500 mt-1">Maintenance request</div>
          </Link>
        </div>
      </div>
    </div>
  )
}