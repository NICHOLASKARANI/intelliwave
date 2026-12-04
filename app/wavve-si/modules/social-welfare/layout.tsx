'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, LayoutDashboard, Users, Folder, FileText, Wallet, MessageSquare, ClipboardCheck, Layers, ArrowLeft } from 'lucide-react'
const TABS = [
  { href: '/wavve-si/modules/social-welfare', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/social-welfare/beneficiaries', label: 'Beneficiaries', icon: Users },
  { href: '/wavve-si/modules/social-welfare/programs', label: 'Programs', icon: Folder },
  { href: '/wavve-si/modules/social-welfare/applications', label: 'Applications', icon: FileText },
  { href: '/wavve-si/modules/social-welfare/disbursements', label: 'Disbursements', icon: Wallet },
  { href: '/wavve-si/modules/social-welfare/appeals', label: 'Appeals', icon: MessageSquare },
  { href: '/wavve-si/modules/social-welfare/audits', label: 'Audits', icon: ClipboardCheck },
  { href: '/wavve-si/modules/social-welfare/templates', label: 'Templates', icon: Layers },
]
export default function WelfareLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4"><ArrowLeft className="w-4 h-4" /> Back to Wavve SI</Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center"><Heart className="w-6 h-6 text-rose-400" /></div>
          <div><h1 className="text-2xl font-bold text-white">Social Welfare</h1><p className="text-sm text-slate-400">Eligibility, disbursements, appeals, audits</p></div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-rose-500 text-rose-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}