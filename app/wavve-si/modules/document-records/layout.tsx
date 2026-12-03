'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FileArchive, LayoutDashboard, ShieldCheck, FileText, Lock, Tag, ArrowLeft } from 'lucide-react'

const TABS = [
  { href: '/wavve-si/modules/document-records', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/wavve-si/modules/document-records/policies', label: 'Retention Policies', icon: ShieldCheck },
  { href: '/wavve-si/modules/document-records/assignments', label: 'Assignments', icon: FileText },
  { href: '/wavve-si/modules/document-records/access-controls', label: 'Access Control', icon: Lock },
  { href: '/wavve-si/modules/document-records/classifications', label: 'Classifications', icon: Tag },
]

export default function DocRecLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link href="/wavve-si/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Wavve SI
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-500/10 flex items-center justify-center">
            <FileArchive className="w-6 h-6 text-slate-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Enterprise Document & Records</h1>
            <p className="text-sm text-slate-400">Retention - Assignments - ACL - Classifications</p>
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
                isActive ? 'border-slate-500 text-slate-300' : 'border-transparent text-slate-400 hover:text-white'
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