'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Layers, LayoutDashboard, Package, GitBranch, FileText, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/product-lifecycle-quality', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/product-lifecycle-quality/items', label: 'Items', icon: Package },
  { href: '/wavve-si/modules/product-lifecycle-quality/revisions', label: 'Revisions', icon: GitBranch },
  { href: '/wavve-si/modules/product-lifecycle-quality/specifications', label: 'Specifications', icon: FileText },
  { href: '/wavve-si/modules/product-lifecycle-quality/ecrs', label: 'ECRs', icon: AlertCircle },
  { href: '/wavve-si/modules/product-lifecycle-quality/quality-tests', label: 'Quality Tests', icon: CheckCircle2 },
]

export default function PlmLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
            <Layers className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Product Lifecycle & Quality</h1>
            <p className="text-sm text-slate-400">Items - Revisions - Specifications - ECRs - Quality Tests</p>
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
                isActive ? 'border-violet-500 text-violet-400' : 'border-transparent text-slate-400 hover:text-white'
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