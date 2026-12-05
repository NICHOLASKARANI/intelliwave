'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Truck, Car, Package, Route, Fuel } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function FleetDashboard() {
  const [stats, setStats] = useState({ activeVehicles: 0, activeShipments: 0, plannedRoutes: 0, fuelCost30d: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authedFetch('/api/wavve-si/fleet/kpis').then(r => r.json()).then(setStats).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Active Vehicles', value: stats.activeVehicles, icon: Car, href: '/wavve-si/modules/fleet/vehicles', color: 'text-sky-400' },
    { label: 'Active Shipments', value: stats.activeShipments, icon: Package, href: '/wavve-si/modules/fleet/shipments', color: 'text-blue-400' },
    { label: 'Planned Routes', value: stats.plannedRoutes, icon: Route, href: '/wavve-si/modules/fleet/routes', color: 'text-indigo-400' },
    { label: 'Fuel Cost (30d)', value: stats.fuelCost30d ? `KES ${Number(stats.fuelCost30d).toLocaleString()}` : '0', icon: Fuel, href: '/wavve-si/modules/fleet/fuel', color: 'text-amber-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Truck className="w-5 h-5 text-sky-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/wavve-si/modules/fleet/vehicles/new" className="p-4 rounded-xl bg-sky-900/10 border border-sky-800/30 hover:bg-sky-900/20 transition-colors">
            <div className="font-bold text-sm">Add Vehicle</div><div className="text-xs text-neutral-500 mt-1">Register fleet</div>
          </Link>
          <Link href="/wavve-si/modules/fleet/shipments/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">New Shipment</div><div className="text-xs text-neutral-500 mt-1">Create freight</div>
          </Link>
          <Link href="/wavve-si/modules/fleet/routes/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">Plan Route</div><div className="text-xs text-neutral-500 mt-1">New route</div>
          </Link>
          <Link href="/wavve-si/modules/fleet/fuel/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Fuel Log</div><div className="text-xs text-neutral-500 mt-1">Record fill</div>
          </Link>
        </div>
      </div>
    </div>
  )
}