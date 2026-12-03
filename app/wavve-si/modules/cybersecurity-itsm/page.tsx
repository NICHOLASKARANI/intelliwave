'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Server, AlertTriangle, GitBranch, Bug, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function ItsmDashboard() {
  const [s, setS] = useState({ activeAssets: 0, openIncidents: 0, pendingChanges: 0, openVulnerabilities: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/itsm/dashboard').then(r => r.json()).then(j => setS(j)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Assets', value: s.activeAssets, icon: Server, href: '/wavve-si/modules/cybersecurity-itsm/assets', color: 'text-sky-400' },
    { label: 'Open Incidents', value: s.openIncidents, icon: AlertTriangle, href: '/wavve-si/modules/cybersecurity-itsm/incidents', color: 'text-red-400' },
    { label: 'Pending Changes', value: s.pendingChanges, icon: GitBranch, href: '/wavve-si/modules/cybersecurity-itsm/changes', color: 'text-amber-400' },
    { label: 'Open Vulnerabilities', value: s.openVulnerabilities, icon: Bug, href: '/wavve-si/modules/cybersecurity-itsm/vulnerabilities', color: 'text-purple-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-sky-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/cybersecurity-itsm/assets" className="p-4 rounded-xl bg-sky-900/10 border border-sky-800/30 hover:bg-sky-900/20">
            <div className="font-bold text-sm">Register Asset</div>
            <div className="text-xs text-neutral-500 mt-1">Add a new IT asset</div>
          </Link>
          <Link href="/wavve-si/modules/cybersecurity-itsm/incidents" className="p-4 rounded-xl bg-red-900/10 border border-red-800/30 hover:bg-red-900/20">
            <div className="font-bold text-sm">Report Incident</div>
            <div className="text-xs text-neutral-500 mt-1">Log a new security incident</div>
          </Link>
          <Link href="/wavve-si/modules/cybersecurity-itsm/vulnerabilities" className="p-4 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:bg-purple-900/20">
            <div className="font-bold text-sm">Log Vulnerability</div>
            <div className="text-xs text-neutral-500 mt-1">Track a new CVE</div>
          </Link>
        </div>
      </div>
    </div>
  )
}