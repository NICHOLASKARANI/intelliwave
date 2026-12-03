'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Recycle, LayoutDashboard, Users, Route, Truck, Box, TrendingUp, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/waste-recycling', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/waste-recycling/customers', label: 'Customers', icon: Users },
  { href: '/wavve-si/modules/waste-recycling/routes', label: 'Routes', icon: Route },
  { href: '/wavve-si/modules/waste-recycling/collections', label: 'Collections', icon: Truck },
  { href: '/wavve-si/modules/waste-recycling/bins', label: 'Bins', icon: Box },
  { href: '/wavve-si/modules/waste-recycling/recycling-batches', label: 'Recycling', icon: TrendingUp },
]

export default function WasteLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-lime-500/10 flex items-center justify-center">
            <Recycle className="w-6 h-6 text-lime-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Waste Management & Recycling</h1>
            <p className="text-sm text-slate-400">Customers - Routes - Collections - Bins - Recycling</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap ${
                isActive ? 'border-lime-500 text-lime-400' : 'border-transparent text-slate-400 hover:text-white'
              }`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}