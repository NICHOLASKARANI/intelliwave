'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, LayoutDashboard, DollarSign, FileText, BadgeCheck, Store, Wallet, Layers, ArrowLeft } from 'lucide-react'
const TABS = [
  { href: '/wavve-si/modules/municipal-revenue', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/municipal-revenue/rates', label: 'Rates', icon: DollarSign },
  { href: '/wavve-si/modules/municipal-revenue/assessments', label: 'Assessments', icon: FileText },
  { href: '/wavve-si/modules/municipal-revenue/permits', label: 'Permits', icon: BadgeCheck },
  { href: '/wavve-si/modules/municipal-revenue/market-fees', label: 'Market Fees', icon: Store },
  { href: '/wavve-si/modules/municipal-revenue/collections', label: 'Collections', icon: Wallet },
  { href: '/wavve-si/modules/municipal-revenue/waivers', label: 'Waivers', icon: FileText },
  { href: '/wavve-si/modules/municipal-revenue/templates', label: 'Templates', icon: Layers },
]
export default function MuniLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4"><ArrowLeft className="w-4 h-4" /> Back to Wavve SI</Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center"><Building2 className="w-6 h-6 text-green-400" /></div>
          <div><h1 className="text-2xl font-bold text-white">Municipal Revenue & Local Tax</h1><p className="text-sm text-slate-400">Property rates, permits, market fees, collections</p></div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-green-500 text-green-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}