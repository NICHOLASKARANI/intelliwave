'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HardHat, LayoutDashboard, FolderKanban, MapPin, CalendarRange, ListChecks, Calculator, Users, ClipboardCheck, Layers, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/construction-engineering', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/construction-engineering/projects', label: 'Projects', icon: FolderKanban },
  { href: '/wavve-si/modules/construction-engineering/sites', label: 'Sites', icon: MapPin },
  { href: '/wavve-si/modules/construction-engineering/schedules', label: 'Schedules', icon: CalendarRange },
  { href: '/wavve-si/modules/construction-engineering/tasks', label: 'Tasks', icon: ListChecks },
  { href: '/wavve-si/modules/construction-engineering/boq', label: 'BOQ', icon: Calculator },
  { href: '/wavve-si/modules/construction-engineering/subcontractors', label: 'Subcontractors', icon: Users },
  { href: '/wavve-si/modules/construction-engineering/inspections', label: 'Inspections', icon: ClipboardCheck },
  { href: '/wavve-si/modules/construction-engineering/templates', label: 'Templates', icon: Layers },
]

export default function ConstructionLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center">
            <HardHat className="w-6 h-6 text-yellow-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Construction & Engineering</h1>
            <p className="text-sm text-slate-400">Schedules, BOQ, subcontractors, site inspections</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href} className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-yellow-500 text-yellow-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}