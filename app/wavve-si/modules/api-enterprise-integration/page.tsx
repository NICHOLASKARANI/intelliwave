'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookOpen, Webhook, Activity, Layers, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ApiDashboard() {
  const [stats, setStats] = useState({ catalog: 0, webhooks: 0, calls: 0, templates: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/api-integration/catalog?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/api-integration/webhooks').then(r => r.json()),
      authedFetch('/api/wavve-si/api-integration/call-logs').then(r => r.json()),
      authedFetch('/api/wavve-si/api-integration/templates').then(r => r.json()),
    ]).then(([c, w, l, t]) => {
      setStats({ catalog: c.total || 0, webhooks: (w.subscriptions || []).length, calls: (l.calls || []).length, templates: (t.templates || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Catalog Entries', value: stats.catalog, icon: BookOpen, href: '/wavve-si/modules/api-enterprise-integration/catalog', color: 'text-sky-400' },
    { label: 'Webhooks', value: stats.webhooks, icon: Webhook, href: '/wavve-si/modules/api-enterprise-integration/webhooks', color: 'text-emerald-400' },
    { label: 'API Calls (recent)', value: stats.calls, icon: Activity, href: '/wavve-si/modules/api-enterprise-integration/call-logs', color: 'text-amber-400' },
    { label: 'Templates', value: stats.templates, icon: Layers, href: '/wavve-si/modules/api-enterprise-integration/templates', color: 'text-purple-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-sky-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/api-enterprise-integration/catalog/new" className="p-4 rounded-xl bg-sky-900/10 border border-sky-800/30 hover:bg-sky-900/20 transition-colors"><div className="font-bold text-sm">New API Catalog</div><div className="text-xs text-neutral-500 mt-1">Register an external API</div></Link>
          <Link href="/wavve-si/modules/api-enterprise-integration/webhooks/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors"><div className="font-bold text-sm">New Webhook</div><div className="text-xs text-neutral-500 mt-1">Subscribe to events</div></Link>
          <Link href="/wavve-si/modules/api-enterprise-integration/templates" className="p-4 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:bg-purple-900/20 transition-colors"><div className="font-bold text-sm">Browse Templates</div><div className="text-xs text-neutral-500 mt-1">Paystack, M-Pesa, AT SMS, Maps</div></Link>
        </div>
      </div>
    </div>
  )
}