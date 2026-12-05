'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PiggyBank, LayoutDashboard, Users, Landmark, Wallet, Coins, HeartHandshake, ArrowLeft, Layers } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/sacco-microfinance', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/sacco-microfinance/members', label: 'Members', icon: Users },
  { href: '/wavve-si/modules/sacco-microfinance/savings', label: 'Savings', icon: PiggyBank },
  { href: '/wavve-si/modules/sacco-microfinance/loans', label: 'Loans', icon: Landmark },
  { href: '/wavve-si/modules/sacco-microfinance/shares', label: 'Shares', icon: Coins },
  { href: '/wavve-si/modules/sacco-microfinance/guarantors', label: 'Guarantors', icon: HeartHandshake },
  { href: '/wavve-si/modules/sacco-microfinance/dividends', label: 'Dividends', icon: Wallet },
  { href: '/wavve-si/modules/sacco-microfinance/templates', label: 'Templates', icon: Layers },
]

export default function SaccoLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <PiggyBank className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">SACCO & Microfinance</h1>
            <p className="text-sm text-slate-400">Members, shares, loans, repayments, dividends</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href} className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}