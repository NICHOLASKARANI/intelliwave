'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Scale, LayoutDashboard, Users, FolderOpen, ListChecks, Clock, Calendar, FileText, DollarSign, Layers, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/law-firm', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/law-firm/clients', label: 'Clients', icon: Users },
  { href: '/wavve-si/modules/law-firm/matters', label: 'Matters', icon: FolderOpen },
  { href: '/wavve-si/modules/law-firm/tasks', label: 'Tasks', icon: ListChecks },
  { href: '/wavve-si/modules/law-firm/time-entries', label: 'Time', icon: Clock },
  { href: '/wavve-si/modules/law-firm/court-dates', label: 'Court Dates', icon: Calendar },
  { href: '/wavve-si/modules/law-firm/documents', label: 'Documents', icon: FileText },
  { href: '/wavve-si/modules/law-firm/invoices', label: 'Invoices', icon: DollarSign },
  { href: '/wavve-si/modules/law-firm/templates', label: 'Templates', icon: Layers },
]

export default function LawLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-500/10 flex items-center justify-center">
            <Scale className="w-6 h-6 text-slate-300" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Law Firm Management</h1>
            <p className="text-sm text-slate-400">Matters, court deadlines, time tracking, billing</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href} className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-slate-400 text-white' : 'border-transparent text-slate-400 hover:text-white'}`}>
              <Icon className="w-4 h-4" /> {tab.label}
            </Link>
          )
        })}
      </div>
      {children}
    </div>
  )
}