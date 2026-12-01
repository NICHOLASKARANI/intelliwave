'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Cpu, Bell, Send, Boxes, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function IotDashboard() {
  const [stats, setStats] = useState({ devices: 0, alerts: 0, commands: 0, groups: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/smart-metering/devices?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/smart-metering/alerts?acknowledged=false').then(r => r.json()),
      authedFetch('/api/wavve-si/smart-metering/commands?status=PENDING').then(r => r.json()),
      authedFetch('/api/wavve-si/smart-metering/groups').then(r => r.json()),
    ]).then(([d, a, c, g]) => {
      setStats({ devices: d.total || 0, alerts: (a.alerts || []).length, commands: (c.commands || []).length, groups: (g.groups || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Devices', value: stats.devices, icon: Cpu, href: '/wavve-si/modules/smart-metering-iot/devices', color: 'text-orange-400' },
    { label: 'Pending Commands', value: stats.commands, icon: Send, href: '/wavve-si/modules/smart-metering-iot/commands', color: 'text-emerald-400' },
    { label: 'Open Alerts', value: stats.alerts, icon: Bell, href: '/wavve-si/modules/smart-metering-iot/alerts', color: 'text-amber-400' },
    { label: 'Groups', value: stats.groups, icon: Boxes, href: '/wavve-si/modules/smart-metering-iot/groups', color: 'text-indigo-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-orange-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/smart-metering-iot/devices/new" className="p-4 rounded-xl bg-orange-900/10 border border-orange-800/30 hover:bg-orange-900/20 transition-colors">
            <div className="font-bold text-sm">Register Device</div>
            <div className="text-xs text-neutral-500 mt-1">Add a meter, sensor, or gateway</div>
          </Link>
          <Link href="/wavve-si/modules/smart-metering-iot/groups/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">New Group</div>
            <div className="text-xs text-neutral-500 mt-1">Organise devices by site/region</div>
          </Link>
          <Link href="/wavve-si/modules/smart-metering-iot/templates" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Browse Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Meter, Water, Cold-Chain, Solar</div>
          </Link>
        </div>
      </div>
    </div>
  )
}