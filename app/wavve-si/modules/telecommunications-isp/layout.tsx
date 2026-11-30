'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Radio, LayoutDashboard, Wifi, Users, Cable, AlertTriangle, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/telecommunications-isp', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/telecommunications-isp/plans', label: 'Plans', icon: Wifi },
  { href: '/wavve-si/modules/telecommunications-isp/subscribers', label: 'Subscribers', icon: Users },
  { href: '/wavve-si/modules/telecommunications-isp/subscriptions', label: 'Subscriptions', icon: Cable },
  { href: '/wavve-si/modules/telecommunications-isp/tickets', label: 'Tickets', icon: AlertTriangle },
]

export default function IspLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center">
            <Radio className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Telecommunications & ISP</h1>
            <p className="text-sm text-slate-400">Plans · Subscribers · Subscriptions · Tickets</p>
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
                isActive ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'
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