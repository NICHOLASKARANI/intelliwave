'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Users, Truck, Recycle, DollarSign, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function WasteDashboard() {
  const [s, setS] = useState({ activeCustomers: 0, pendingCollections: 0, totalRecycledKg: 0, recyclingRevenue: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/waste/dashboard').then(r => r.json()).then(j => setS(j)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Customers', value: s.activeCustomers, icon: Users, href: '/wavve-si/modules/waste-recycling/customers', color: 'text-lime-400' },
    { label: 'Pending Collections', value: s.pendingCollections, icon: Truck, href: '/wavve-si/modules/waste-recycling/collections', color: 'text-amber-400' },
    { label: 'Recycled (kg)', value: (s.totalRecycledKg || 0).toFixed(1), icon: Recycle, href: '/wavve-si/modules/waste-recycling/recycling-batches', color: 'text-blue-400' },
    { label: 'Revenue', value: 'KES ' + (s.recyclingRevenue || 0).toLocaleString(), icon: DollarSign, href: '/wavve-si/modules/waste-recycling/recycling-batches', color: 'text-green-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg">
              <Icon className={`w-6 h-6 ${c.color} mb-3`} />
              <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
              <div className="text-2xl font-bold font-mono">{loading ? '...' : c.value}</div>
            </Link>
          )
        })}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-lime-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/waste-recycling/customers/new" className="p-4 rounded-xl bg-lime-900/10 border border-lime-800/30 hover:bg-lime-900/20">
            <div className="font-bold text-sm">Add Customer</div>
            <div className="text-xs text-neutral-500 mt-1">Register a waste generator</div>
          </Link>
          <Link href="/wavve-si/modules/waste-recycling/collections" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20">
            <div className="font-bold text-sm">Schedule Collection</div>
            <div className="text-xs text-neutral-500 mt-1">Plan a pickup</div>
          </Link>
          <Link href="/wavve-si/modules/waste-recycling/recycling-batches" className="p-4 rounded-xl bg-green-900/10 border border-green-800/30 hover:bg-green-900/20">
            <div className="font-bold text-sm">Recycling Batch</div>
            <div className="text-xs text-neutral-500 mt-1">Record recycled material</div>
          </Link>
        </div>
      </div>
    </div>
  )
}