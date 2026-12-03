'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { HardHat, FolderKanban, ListChecks, ClipboardCheck, DollarSign, Loader2, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function ConstructionDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/construction/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Projects', value: s?.projects ?? '—', sub: `${s?.activeProjects ?? 0} active`, icon: FolderKanban, href: '/wavve-si/modules/construction-engineering/projects', color: 'text-yellow-400' },
    { label: 'Open Tasks', value: s?.tasksOpen ?? '—', sub: `${s?.tasksTotal ?? 0} total`, icon: ListChecks, href: '/wavve-si/modules/construction-engineering/tasks', color: 'text-orange-400' },
    { label: 'Inspections', value: s?.inspectionsTotal ?? '—', sub: `${s?.inspectionsFailed ?? 0} failed`, icon: ClipboardCheck, href: '/wavve-si/modules/construction-engineering/inspections', color: 'text-red-400' },
    { label: 'BOQ Total', value: s?.boqTotalKes != null ? 'KES ' + Number(s.boqTotalKes).toFixed(0) : '—', sub: 'all projects', icon: DollarSign, href: '/wavve-si/modules/construction-engineering/boq', color: 'text-emerald-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => { const Icon = c.icon; return (
          <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
            <Icon className={`w-6 h-6 ${c.color} mb-3`} />
            <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
            <div className="text-2xl font-bold font-mono">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : c.value}</div>
            <div className="text-[10px] text-neutral-500 mt-1">{c.sub}</div>
          </Link>
        )})}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-yellow-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/construction-engineering/projects/new" className="p-4 rounded-xl bg-yellow-900/10 border border-yellow-800/30 hover:bg-yellow-900/20 transition-colors">
            <div className="font-bold text-sm">New Project</div>
            <div className="text-xs text-neutral-500 mt-1">Register a construction project</div>
          </Link>
          <Link href="/wavve-si/modules/construction-engineering/tasks/new" className="p-4 rounded-xl bg-orange-900/10 border border-orange-800/30 hover:bg-orange-900/20 transition-colors">
            <div className="font-bold text-sm">New Task</div>
            <div className="text-xs text-neutral-500 mt-1">Schedule work</div>
          </Link>
          <Link href="/wavve-si/modules/construction-engineering/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Residential, Commercial, Renovation, Infrastructure</div>
          </Link>
        </div>
      </div>
    </div>
  )
}