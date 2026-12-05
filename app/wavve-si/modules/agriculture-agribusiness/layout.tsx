'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Sprout, LayoutDashboard, Tractor, Map, Leaf, Calendar, Wheat, Bird, Package, ShoppingCart, Layers, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/agriculture-agribusiness', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/agriculture-agribusiness/farms', label: 'Farms', icon: Tractor },
  { href: '/wavve-si/modules/agriculture-agribusiness/fields', label: 'Fields', icon: Map },
  { href: '/wavve-si/modules/agriculture-agribusiness/crops', label: 'Crops', icon: Leaf },
  { href: '/wavve-si/modules/agriculture-agribusiness/plantings', label: 'Plantings', icon: Calendar },
  { href: '/wavve-si/modules/agriculture-agribusiness/harvests', label: 'Harvests', icon: Wheat },
  { href: '/wavve-si/modules/agriculture-agribusiness/livestock', label: 'Livestock', icon: Bird },
  { href: '/wavve-si/modules/agriculture-agribusiness/inputs', label: 'Inputs', icon: Package },
  { href: '/wavve-si/modules/agriculture-agribusiness/sales', label: 'Sales', icon: ShoppingCart },
  { href: '/wavve-si/modules/agriculture-agribusiness/templates', label: 'Templates', icon: Layers },
]

export default function AgriLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-lime-500/10 flex items-center justify-center">
            <Sprout className="w-6 h-6 text-lime-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Agriculture & Agribusiness</h1>
            <p className="text-sm text-slate-400">Farm mapping, planting calendars, harvest, market</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href} className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-lime-500 text-lime-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}