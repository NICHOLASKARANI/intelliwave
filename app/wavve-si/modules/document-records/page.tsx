'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ShieldCheck, FileText, AlertTriangle, Lock, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function DocRecDashboard() {
  const [s, setS] = useState({ activePolicies: 0, activeAssignments: 0, legalHolds: 0, aclEntries: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/docrec/dashboard').then(r => r.json()).then(j => setS(j)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Policies', value: s.activePolicies, icon: ShieldCheck, href: '/wavve-si/modules/document-records/policies', color: 'text-slate-300' },
    { label: 'Active Assignments', value: s.activeAssignments, icon: FileText, href: '/wavve-si/modules/document-records/assignments', color: 'text-blue-400' },
    { label: 'Legal Holds', value: s.legalHolds, icon: AlertTriangle, href: '/wavve-si/modules/document-records/assignments', color: 'text-red-400' },
    { label: 'ACL Entries', value: s.aclEntries, icon: Lock, href: '/wavve-si/modules/document-records/access-controls', color: 'text-green-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg">
              <Icon className={`w-6 h-6 ${c.color} mb-3`} />
              <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
              <div className="text-2xl font-bold font-mono">{loading ? '...' : c.value}</div>
            </Link>
          )
        })}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-slate-400" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/document-records/policies" className="p-4 rounded-xl bg-slate-900/10 border border-slate-800/30 hover:bg-slate-900/20">
            <div className="font-bold text-sm">Create Policy</div>
            <div className="text-xs text-neutral-500 mt-1">Define a retention rule</div>
          </Link>
          <Link href="/wavve-si/modules/document-records/assignments" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20">
            <div className="font-bold text-sm">Assign Retention</div>
            <div className="text-xs text-neutral-500 mt-1">Attach policy to document</div>
          </Link>
          <Link href="/wavve-si/modules/document-records/classifications" className="p-4 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:bg-purple-900/20">
            <div className="font-bold text-sm">Classify</div>
            <div className="text-xs text-neutral-500 mt-1">Define sensitivity levels</div>
          </Link>
        </div>
      </div>
    </div>
  )
}