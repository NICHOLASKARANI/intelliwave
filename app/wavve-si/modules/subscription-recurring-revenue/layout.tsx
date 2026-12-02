'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Repeat, LayoutDashboard, Layers, Users, Receipt, AlertTriangle, Ticket, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/subscription-recurring-revenue', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/subscription-recurring-revenue/plans', label: 'Plans', icon: Layers },
  { href: '/wavve-si/modules/subscription-recurring-revenue/cycles', label: 'Subscriptions', icon: Users },
  { href: '/wavve-si/modules/subscription-recurring-revenue/invoices', label: 'Invoices', icon: Receipt },
  { href: '/wavve-si/modules/subscription-recurring-revenue/dunning', label: 'Dunning', icon: AlertTriangle },
  { href: '/wavve-si/modules/subscription-recurring-revenue/coupons', label: 'Coupons', icon: Ticket },
  { href: '/wavve-si/modules/subscription-recurring-revenue/templates', label: 'Templates', icon: Layers },
]

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-teal-500/10 flex items-center justify-center"><Repeat className="w-6 h-6 text-teal-400" /></div>
          <div><h1 className="text-2xl font-bold text-white">Subscription & Recurring Revenue</h1><p className="text-sm text-slate-400">Plans, billing cycles, proration, dunning</p></div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-teal-500 text-teal-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}