'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Warehouse, Grid3X3, PackageCheck, ClipboardCheck, Truck } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function WarehouseDashboard() {
  const [stats, setStats] = useState({ bins: 0, pendingReceipts: 0, activePicks: 0, activeDispatches: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authedFetch('/api/wavve-si/warehouse/kpis').then(r => r.json()).then(setStats).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Bins', value: stats.bins, icon: Grid3X3, href: '/wavve-si/modules/warehouse/bins', color: 'text-cyan-400' },
    { label: 'Pending Receipts', value: stats.pendingReceipts, icon: PackageCheck, href: '/wavve-si/modules/warehouse/receipts', color: 'text-blue-400' },
    { label: 'Active Picks', value: stats.activePicks, icon: ClipboardCheck, href: '/wavve-si/modules/warehouse/picks', color: 'text-amber-400' },
    { label: 'Active Dispatches', value: stats.activeDispatches, icon: Truck, href: '/wavve-si/modules/warehouse/dispatches', color: 'text-emerald-400' },
  ]

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Warehouse className="w-5 h-5 text-cyan-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/wavve-si/modules/warehouse/bins/new" className="p-4 rounded-xl bg-cyan-900/10 border border-cyan-800/30 hover:bg-cyan-900/20 transition-colors">
            <div className="font-bold text-sm">New Bin</div><div className="text-xs text-neutral-500 mt-1">Add storage location</div>
          </Link>
          <Link href="/wavve-si/modules/warehouse/receipts/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Receive Goods</div><div className="text-xs text-neutral-500 mt-1">Create receipt</div>
          </Link>
          <Link href="/wavve-si/modules/warehouse/picks/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">New Pick List</div><div className="text-xs text-neutral-500 mt-1">Start picking</div>
          </Link>
          <Link href="/wavve-si/modules/warehouse/dispatches/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Dispatch</div><div className="text-xs text-neutral-500 mt-1">Ship order</div>
          </Link>
        </div>
      </div>
    </div>
  )
}