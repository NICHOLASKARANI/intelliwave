'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Trees, LayoutDashboard, Leaf, FileText, Package, Link2, Sprout, Layers, ArrowLeft } from 'lucide-react'
const TABS = [
  { href: '/wavve-si/modules/forestry', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/forestry/stands', label: 'Stands', icon: Trees },
  { href: '/wavve-si/modules/forestry/trees', label: 'Trees', icon: Leaf },
  { href: '/wavve-si/modules/forestry/permits', label: 'Permits', icon: FileText },
  { href: '/wavve-si/modules/forestry/lots', label: 'Timber Lots', icon: Package },
  { href: '/wavve-si/modules/forestry/custody', label: 'Chain of Custody', icon: Link2 },
  { href: '/wavve-si/modules/forestry/reforestation', label: 'Reforestation', icon: Sprout },
  { href: '/wavve-si/modules/forestry/templates', label: 'Templates', icon: Layers },
]
export default function ForestLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4"><ArrowLeft className="w-4 h-4" /> Back to Wavve SI</Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center"><Trees className="w-6 h-6 text-emerald-400" /></div>
          <div><h1 className="text-2xl font-bold text-white">Forestry</h1><p className="text-sm text-slate-400">Inventories, harvesting permits, chain of custody</p></div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}