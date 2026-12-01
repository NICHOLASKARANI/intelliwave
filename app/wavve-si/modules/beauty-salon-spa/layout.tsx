'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Sparkles, LayoutDashboard, Scissors, Users, Calendar, Package, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/beauty-salon-spa', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/beauty-salon-spa/appointments', label: 'Appointments', icon: Calendar },
  { href: '/wavve-si/modules/beauty-salon-spa/services', label: 'Services', icon: Scissors },
  { href: '/wavve-si/modules/beauty-salon-spa/staff', label: 'Staff', icon: Users },
  { href: '/wavve-si/modules/beauty-salon-spa/clients', label: 'Clients', icon: Users },
  { href: '/wavve-si/modules/beauty-salon-spa/packages', label: 'Packages', icon: Package },
]

export default function SalonLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-pink-500/10 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-pink-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Beauty, Salon & Spa</h1>
            <p className="text-sm text-slate-400">Appointments, staff rosters, packages, loyalty</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href} className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-pink-500 text-pink-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}