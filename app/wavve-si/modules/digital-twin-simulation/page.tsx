'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Box, Radio, Bell, FlaskConical, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function DigitalTwinDashboard() {
  const [stats, setStats] = useState({ twins: 0, simulations: 0, alerts: 0, scenarios: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/digital-twin/twins?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/digital-twin/simulations').then(r => r.json()),
      authedFetch('/api/wavve-si/digital-twin/alerts?acknowledged=false').then(r => r.json()),
      authedFetch('/api/wavve-si/digital-twin/scenarios').then(r => r.json()),
    ]).then(([t, sim, a, sc]) => {
      setStats({ twins: t.total || 0, simulations: (sim.simulations || []).length, alerts: (a.alerts || []).length, scenarios: (sc.scenarios || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Digital Twins', value: stats.twins, icon: Box, href: '/wavve-si/modules/digital-twin-simulation/twins', color: 'text-cyan-400' },
    { label: 'Scenarios', value: stats.scenarios, icon: FlaskConical, href: '/wavve-si/modules/digital-twin-simulation/scenarios', color: 'text-indigo-400' },
    { label: 'Simulations Run', value: stats.simulations, icon: Radio, href: '/wavve-si/modules/digital-twin-simulation/simulations', color: 'text-emerald-400' },
    { label: 'Open Alerts', value: stats.alerts, icon: Bell, href: '/wavve-si/modules/digital-twin-simulation/alerts', color: 'text-amber-400' },
  ]

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
              <Icon className={`w-6 h-6 ${c.color} mb-3`} />
              <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
              <div className="text-2xl font-bold font-mono">{loading ? '…' : c.value}</div>
            </Link>
          )
        })}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-cyan-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/digital-twin-simulation/twins/new" className="p-4 rounded-xl bg-cyan-900/10 border border-cyan-800/30 hover:bg-cyan-900/20 transition-colors">
            <div className="font-bold text-sm">New Digital Twin</div>
            <div className="text-xs text-neutral-500 mt-1">Model a physical asset</div>
          </Link>
          <Link href="/wavve-si/modules/digital-twin-simulation/scenarios/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">Create Scenario</div>
            <div className="text-xs text-neutral-500 mt-1">Define what-if parameters</div>
          </Link>
          <Link href="/wavve-si/modules/digital-twin-simulation/templates" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Browse Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Factory, HVAC, Fleet, Water</div>
          </Link>
        </div>
      </div>
    </div>
  )
}