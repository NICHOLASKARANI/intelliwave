'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Users, Wifi, Cable, AlertTriangle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function IspDashboard() {
  const [s, setS] = useState({ activeSubscribers: 0, activePlans: 0, activeSubscriptions: 0, openTickets: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/isp/dashboard').then(r => r.json()).then(j => setS(j)).catch(()=>{}).finally(()=>setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Subscribers', value: s.activeSubscribers, icon: Users, href: '/wavve-si/modules/telecommunications-isp/subscribers', color: 'text-cyan-400' },
    { label: 'Active Plans', value: s.activePlans, icon: Wifi, href: '/wavve-si/modules/telecommunications-isp/plans', color: 'text-blue-400' },
    { label: 'Active Subscriptions', value: s.activeSubscriptions, icon: Cable, href: '/wavve-si/modules/telecommunications-isp/subscriptions', color: 'text-green-400' },
    { label: 'Open Tickets', value: s.openTickets, icon: AlertTriangle, href: '/wavve-si/modules/telecommunications-isp/tickets', color: 'text-amber-400' },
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
              <div className="text-2xl font-bold font-mono">{loading ? '…' : c.value}</div>
            </Link>
          )
        })}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-cyan-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/telecommunications-isp/plans/new" className="p-4 rounded-xl bg-cyan-900/10 border border-cyan-800/30 hover:bg-cyan-900/20">
            <div className="font-bold text-sm">Add Plan</div>
            <div className="text-xs text-neutral-500 mt-1">Create a new ISP service plan</div>
          </Link>
          <Link href="/wavve-si/modules/telecommunications-isp/subscribers/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20">
            <div className="font-bold text-sm">Register Subscriber</div>
            <div className="text-xs text-neutral-500 mt-1">Add a new customer to the network</div>
          </Link>
          <Link href="/wavve-si/modules/telecommunications-isp/tickets" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20">
            <div className="font-bold text-sm">View Tickets</div>
            <div className="text-xs text-neutral-500 mt-1">Faults and installation requests</div>
          </Link>
        </div>
      </div>
    </div>
  )
}