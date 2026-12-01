'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Factory, LayoutDashboard, Cog, Activity, Wrench, AlertTriangle, ClipboardList, Layers, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/factory', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/factory/machines', label: 'Machines', icon: Cog },
  { href: '/wavve-si/modules/factory/telemetry', label: 'Telemetry', icon: Activity },
  { href: '/wavve-si/modules/factory/maintenance', label: 'Maintenance', icon: Wrench },
  { href: '/wavve-si/modules/factory/alerts', label: 'Alerts', icon: AlertTriangle },
  { href: '/wavve-si/modules/factory/work-orders', label: 'Work Orders', icon: ClipboardList },
  { href: '/wavve-si/modules/factory/templates', label: 'Templates', icon: Layers },
]

export default function FactoryLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
            <Factory className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Smart Factory</h1>
            <p className="text-sm text-slate-400">Production planning, telemetry, predictive maintenance</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href} className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}