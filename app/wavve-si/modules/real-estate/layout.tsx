'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, LayoutDashboard, Building2, FileText, DollarSign, Wrench, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/real-estate', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/real-estate/properties', label: 'Properties', icon: Building2 },
  { href: '/wavve-si/modules/real-estate/listings', label: 'Listings', icon: Home },
  { href: '/wavve-si/modules/real-estate/leases', label: 'Leases', icon: FileText },
  { href: '/wavve-si/modules/real-estate/rent', label: 'Rent', icon: DollarSign },
  { href: '/wavve-si/modules/real-estate/maintenance', label: 'Maintenance', icon: Wrench },
]

export default function RealEstateLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
            <Building2 className="w-6 h-6 text-orange-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Real Estate & Property</h1>
            <p className="text-sm text-slate-400">Properties, listings, leases, rent, maintenance</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                isActive ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-white'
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