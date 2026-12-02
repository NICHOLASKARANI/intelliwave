'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Target, DollarSign, TrendingUp, MousePointerClick, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AdsDashboard() {
  const [stats, setStats] = useState({ campaigns: 0, spendKes: 0, conversions: 0, cpaKes: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/advertising/campaigns?limit=200').then(r => r.json()).then((j: any) => {
      const cs = j.campaigns || []
      const spend = cs.reduce((s: number, c: any) => s + Number(c.spentKes || 0), 0)
      const conv = cs.reduce((s: number, c: any) => s + Number(c.conversions || 0), 0)
      setStats({ campaigns: cs.length, spendKes: spend, conversions: conv, cpaKes: conv > 0 ? Math.round(spend / conv) : 0 })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Campaigns', value: stats.campaigns, icon: Target, href: '/wavve-si/modules/digital-advertising/campaigns', color: 'text-pink-400' },
    { label: 'Total Spend (KES)', value: Math.round(stats.spendKes).toLocaleString(), icon: DollarSign, href: '/wavve-si/modules/digital-advertising/spend', color: 'text-amber-400' },
    { label: 'Conversions', value: stats.conversions, icon: TrendingUp, href: '/wavve-si/modules/digital-advertising/conversions', color: 'text-emerald-400' },
    { label: 'CPA (KES)', value: stats.cpaKes.toLocaleString(), icon: MousePointerClick, href: '/wavve-si/modules/digital-advertising/conversions', color: 'text-teal-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-pink-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/digital-advertising/campaigns/new" className="p-4 rounded-xl bg-pink-900/10 border border-pink-800/30 hover:bg-pink-900/20 transition-colors">
            <div className="font-bold text-sm">New Campaign</div><div className="text-xs text-neutral-500 mt-1">Launch a Facebook, Google, TikTok campaign</div>
          </Link>
          <Link href="/wavve-si/modules/digital-advertising/spend/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Log Spend</div><div className="text-xs text-neutral-500 mt-1">Record a spend entry</div>
          </Link>
          <Link href="/wavve-si/modules/digital-advertising/templates" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Browse Templates</div><div className="text-xs text-neutral-500 mt-1">Meta, Google, Radio, Billboard</div>
          </Link>
        </div>
      </div>
    </div>
  )
}