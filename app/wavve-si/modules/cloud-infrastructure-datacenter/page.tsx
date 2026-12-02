'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Cpu, HardDrive, Network, AlertTriangle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CloudDashboard() {
  const [stats, setStats] = useState({ nodes: 0, volumes: 0, networks: 0, incidents: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/cloud/nodes?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/cloud/storage').then(r => r.json()),
      authedFetch('/api/wavve-si/cloud/networks').then(r => r.json()),
      authedFetch('/api/wavve-si/cloud/incidents?status=OPEN').then(r => r.json()),
    ]).then(([n, v, w, i]) => {
      setStats({ nodes: n.total || 0, volumes: (v.volumes || []).length, networks: (w.networks || []).length, incidents: (i.incidents || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Compute Nodes', value: stats.nodes, icon: Cpu, href: '/wavve-si/modules/cloud-infrastructure-datacenter/nodes', color: 'text-blue-400' },
    { label: 'Storage Volumes', value: stats.volumes, icon: HardDrive, href: '/wavve-si/modules/cloud-infrastructure-datacenter/storage', color: 'text-emerald-400' },
    { label: 'Networks', value: stats.networks, icon: Network, href: '/wavve-si/modules/cloud-infrastructure-datacenter/networks', color: 'text-amber-400' },
    { label: 'Open Incidents', value: stats.incidents, icon: AlertTriangle, href: '/wavve-si/modules/cloud-infrastructure-datacenter/incidents', color: 'text-red-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-blue-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/nodes/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors"><div className="font-bold text-sm">Add Node</div><div className="text-xs text-neutral-500 mt-1">Register a compute node</div></Link>
          <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/maintenance/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors"><div className="font-bold text-sm">Schedule Maintenance</div><div className="text-xs text-neutral-500 mt-1">Plan a maintenance window</div></Link>
          <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/templates" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors"><div className="font-bold text-sm">Browse Templates</div><div className="text-xs text-neutral-500 mt-1">AWS, GCP, Azure, On-Prem</div></Link>
        </div>
      </div>
    </div>
  )
}