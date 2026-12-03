'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FolderOpen, TestTube, FlaskConical, Cog, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function LabDashboard() {
  const [s, setS] = useState({ activeProjects: 0, availableSamples: 0, pendingTests: 0, activeEquipment: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/research/dashboard').then(r => r.json()).then(j => setS(j)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Projects', value: s.activeProjects, icon: FolderOpen, href: '/wavve-si/modules/laboratory-research/projects', color: 'text-teal-400' },
    { label: 'Available Samples', value: s.availableSamples, icon: TestTube, href: '/wavve-si/modules/laboratory-research/samples', color: 'text-blue-400' },
    { label: 'Pending Tests', value: s.pendingTests, icon: FlaskConical, href: '/wavve-si/modules/laboratory-research/tests', color: 'text-amber-400' },
    { label: 'Active Equipment', value: s.activeEquipment, icon: Cog, href: '/wavve-si/modules/laboratory-research/equipment', color: 'text-green-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-teal-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/laboratory-research/projects/new" className="p-4 rounded-xl bg-teal-900/10 border border-teal-800/30 hover:bg-teal-900/20">
            <div className="font-bold text-sm">New Project</div>
            <div className="text-xs text-neutral-500 mt-1">Start a research project</div>
          </Link>
          <Link href="/wavve-si/modules/laboratory-research/samples" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20">
            <div className="font-bold text-sm">Register Sample</div>
            <div className="text-xs text-neutral-500 mt-1">Log a new specimen</div>
          </Link>
          <Link href="/wavve-si/modules/laboratory-research/tests" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20">
            <div className="font-bold text-sm">New Test</div>
            <div className="text-xs text-neutral-500 mt-1">Run a test on a sample</div>
          </Link>
        </div>
      </div>
    </div>
  )
}