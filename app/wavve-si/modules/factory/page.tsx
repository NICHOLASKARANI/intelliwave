'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Factory, Cog, ClipboardList, AlertTriangle, Activity, Loader2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function FactoryDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/factory/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Machines', value: s?.machines?.total ?? '—', sub: `${s?.machines?.active ?? 0} active · ${s?.machines?.fault ?? 0} fault`, icon: Cog, href: '/wavve-si/modules/factory/machines', color: 'text-sky-400' },
    { label: 'Work Orders', value: s?.workOrders?.total ?? '—', sub: `${s?.workOrders?.planned ?? 0} planned · ${s?.workOrders?.active ?? 0} running`, icon: ClipboardList, href: '/wavve-si/modules/factory/work-orders', color: 'text-emerald-400' },
    { label: 'Open Alerts', value: s?.alerts?.pending ?? '—', sub: `${s?.alerts?.critical ?? 0} critical`, icon: AlertTriangle, href: '/wavve-si/modules/factory/alerts', color: 'text-red-400' },
    { label: 'Telemetry (24h)', value: s?.telemetry24h ?? '—', sub: 'sensor readings', icon: Activity, href: '/wavve-si/modules/factory/telemetry', color: 'text-purple-400' },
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
              <div className="text-2xl font-bold font-mono">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : c.value}</div>
              <div className="text-[10px] text-neutral-500 mt-1">{c.sub}</div>
            </Link>
          )
        })}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Factory className="w-5 h-5 text-sky-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Link href="/wavve-si/modules/factory/machines/new" className="p-4 rounded-xl bg-sky-900/10 border border-sky-800/30 hover:bg-sky-900/20 transition-colors">
            <div className="font-bold text-sm">Register Machine</div>
            <div className="text-xs text-neutral-500 mt-1">Add equipment to telemetry fleet</div>
          </Link>
          <Link href="/wavve-si/modules/factory/work-orders/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">New Work Order</div>
            <div className="text-xs text-neutral-500 mt-1">Schedule a production run</div>
          </Link>
        </div>
      </div>
    </div>
  )
}