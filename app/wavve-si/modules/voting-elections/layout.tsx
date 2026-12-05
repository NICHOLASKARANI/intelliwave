'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Vote, LayoutDashboard, ListChecks, Users, UserCheck, FileCheck, BarChart3, History, Layers, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/voting-elections', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/voting-elections/elections', label: 'Elections', icon: ListChecks },
  { href: '/wavve-si/modules/voting-elections/voters', label: 'Voters', icon: Users },
  { href: '/wavve-si/modules/voting-elections/candidates', label: 'Candidates', icon: UserCheck },
  { href: '/wavve-si/modules/voting-elections/ballots', label: 'Ballots', icon: FileCheck },
  { href: '/wavve-si/modules/voting-elections/results', label: 'Results', icon: BarChart3 },
  { href: '/wavve-si/modules/voting-elections/audit-logs', label: 'Audit Log', icon: History },
  { href: '/wavve-si/modules/voting-elections/templates', label: 'Templates', icon: Layers },
]

export default function VotingLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
            <Vote className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Voting & Elections Management</h1>
            <p className="text-sm text-slate-400">Voter registration, secret ballots, audit trail, tallying</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href} className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}