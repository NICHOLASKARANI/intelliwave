'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Trees, Leaf, FileText, Package, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ForestDashboard() {
  const [stats, setStats] = useState({ stands: 0, trees: 0, activePermits: 0, lots: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/forestry/stands').then(r => r.json()),
      authedFetch('/api/wavve-si/forestry/trees').then(r => r.json()),
      authedFetch('/api/wavve-si/forestry/permits?status=ACTIVE').then(r => r.json()),
      authedFetch('/api/wavve-si/forestry/lots?status=AVAILABLE').then(r => r.json()),
    ]).then(([f, t, p, l]) => {
      setStats({ stands: (f.stands || []).length, trees: (t.trees || []).length, activePermits: (p.permits || []).length, lots: (l.lots || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Forest Stands', value: stats.stands, icon: Trees, href: '/wavve-si/modules/forestry/stands', color: 'text-emerald-400' },
    { label: 'Tree Records', value: stats.trees, icon: Leaf, href: '/wavve-si/modules/forestry/trees', color: 'text-green-400' },
    { label: 'Active Permits', value: stats.activePermits, icon: FileText, href: '/wavve-si/modules/forestry/permits', color: 'text-amber-400' },
    { label: 'Available Lots', value: stats.lots, icon: Package, href: '/wavve-si/modules/forestry/lots', color: 'text-teal-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => { const Icon = c.icon; return (
          <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
            <Icon className={`w-6 h-6 ${c.color} mb-3`} />
            <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
            <div className="text-2xl font-bold font-mono">{loading ? '…' : c.value}</div>
          </Link>
        )})}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-emerald-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/forestry/stands/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors"><div className="font-bold text-sm">New Forest Stand</div><div className="text-xs text-neutral-500 mt-1">Register a stand</div></Link>
          <Link href="/wavve-si/modules/forestry/permits/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors"><div className="font-bold text-sm">Issue Permit</div><div className="text-xs text-neutral-500 mt-1">Harvest/transport permit</div></Link>
          <Link href="/wavve-si/modules/forestry/reforestation/new" className="p-4 rounded-xl bg-teal-900/10 border border-teal-800/30 hover:bg-teal-900/20 transition-colors"><div className="font-bold text-sm">Log Reforestation</div><div className="text-xs text-neutral-500 mt-1">Planting/thinning activity</div></Link>
        </div>
      </div>
    </div>
  )
}