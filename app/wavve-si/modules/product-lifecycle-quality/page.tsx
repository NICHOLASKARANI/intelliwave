'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, AlertCircle, CheckCircle2, FileText, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function PlmDashboard() {
  const [s, setS] = useState({ activeItems: 0, openEcrs: 0, pendingTests: 0, totalSpecifications: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/plm/dashboard').then(r => r.json()).then(j => setS(j)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Items', value: s.activeItems, icon: Package, href: '/wavve-si/modules/product-lifecycle-quality/items', color: 'text-violet-400' },
    { label: 'Open ECRs', value: s.openEcrs, icon: AlertCircle, href: '/wavve-si/modules/product-lifecycle-quality/ecrs', color: 'text-amber-400' },
    { label: 'Pending Tests', value: s.pendingTests, icon: CheckCircle2, href: '/wavve-si/modules/product-lifecycle-quality/quality-tests', color: 'text-blue-400' },
    { label: 'Specifications', value: s.totalSpecifications, icon: FileText, href: '/wavve-si/modules/product-lifecycle-quality/specifications', color: 'text-green-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-violet-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/product-lifecycle-quality/items/new" className="p-4 rounded-xl bg-violet-900/10 border border-violet-800/30 hover:bg-violet-900/20">
            <div className="font-bold text-sm">Register Item</div>
            <div className="text-xs text-neutral-500 mt-1">Add a PLM item</div>
          </Link>
          <Link href="/wavve-si/modules/product-lifecycle-quality/ecrs" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20">
            <div className="font-bold text-sm">New ECR</div>
            <div className="text-xs text-neutral-500 mt-1">Engineering change request</div>
          </Link>
          <Link href="/wavve-si/modules/product-lifecycle-quality/quality-tests" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20">
            <div className="font-bold text-sm">Quality Test</div>
            <div className="text-xs text-neutral-500 mt-1">Record inspection result</div>
          </Link>
        </div>
      </div>
    </div>
  )
}