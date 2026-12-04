'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Users, Package, ClipboardList, Send, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function BloodDashboard() {
  const [stats, setStats] = useState({ donors: 0, units: 0, pendingRequests: 0, issues: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/blood-bank/donors').then(r => r.json()),
      authedFetch('/api/wavve-si/blood-bank/units?status=AVAILABLE').then(r => r.json()),
      authedFetch('/api/wavve-si/blood-bank/requests?status=PENDING').then(r => r.json()),
      authedFetch('/api/wavve-si/blood-bank/issues').then(r => r.json()),
    ]).then(([d, u, r, i]) => {
      setStats({ donors: (d.donors || []).length, units: (u.units || []).length, pendingRequests: (r.requests || []).length, issues: (i.issues || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Donors', value: stats.donors, icon: Users, href: '/wavve-si/modules/blood-bank/donors', color: 'text-red-400' },
    { label: 'Available Units', value: stats.units, icon: Package, href: '/wavve-si/modules/blood-bank/units', color: 'text-emerald-400' },
    { label: 'Pending Requests', value: stats.pendingRequests, icon: ClipboardList, href: '/wavve-si/modules/blood-bank/requests', color: 'text-amber-400' },
    { label: 'Recent Issues', value: stats.issues, icon: Send, href: '/wavve-si/modules/blood-bank/issues', color: 'text-teal-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-red-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/blood-bank/donors/new" className="p-4 rounded-xl bg-red-900/10 border border-red-800/30 hover:bg-red-900/20 transition-colors"><div className="font-bold text-sm">Register Donor</div><div className="text-xs text-neutral-500 mt-1">Add a donor</div></Link>
          <Link href="/wavve-si/modules/blood-bank/requests/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors"><div className="font-bold text-sm">New Request</div><div className="text-xs text-neutral-500 mt-1">Request blood</div></Link>
          <Link href="/wavve-si/modules/blood-bank/units" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors"><div className="font-bold text-sm">View Units</div><div className="text-xs text-neutral-500 mt-1">Available inventory</div></Link>
        </div>
      </div>
    </div>
  )
}