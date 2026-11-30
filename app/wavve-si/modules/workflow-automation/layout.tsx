'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Workflow, LayoutDashboard, ListChecks, FileSpreadsheet, Inbox, Layers, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/workflow-automation', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/workflow-automation/workflows', label: 'Workflows', icon: ListChecks },
  { href: '/wavve-si/modules/workflow-automation/forms', label: 'Forms', icon: FileSpreadsheet },
  { href: '/wavve-si/modules/workflow-automation/instances', label: 'Instances', icon: Workflow },
  { href: '/wavve-si/modules/workflow-automation/templates', label: 'Templates', icon: Layers },
  { href: '/wavve-si/modules/workflow-automation/inbox', label: 'My Inbox', icon: Inbox },
]

export default function WorkflowAutomationLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
            <Workflow className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Workflow Automation</h1>
            <p className="text-sm text-slate-400">Visual workflows, forms, approval rules, templates</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 mb-6 border-b border-white/10 overflow-x-auto">
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.exact ? pathname === tab.href : pathname?.startsWith(tab.href)
          return (
            <Link key={tab.href} href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                isActive ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-white'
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