'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Image as ImageIcon, KeyRound, ShieldCheck, Layers, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function MediaDashboard() {
  const [stats, setStats] = useState({ assets: 0, licenses: 0, rights: 0, collections: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/digital-assets/assets?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/digital-assets/licenses?status=ACTIVE').then(r => r.json()),
      authedFetch('/api/wavve-si/digital-assets/rights').then(r => r.json()),
      authedFetch('/api/wavve-si/digital-assets/collections').then(r => r.json()),
    ]).then(([a, l, ri, c]) => {
      setStats({ assets: a.total || 0, licenses: (l.licenses || []).length, rights: (ri.rights || []).length, collections: (c.collections || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Assets', value: stats.assets, icon: ImageIcon, href: '/wavve-si/modules/digital-asset-rights/assets', color: 'text-fuchsia-400' },
    { label: 'Active Licenses', value: stats.licenses, icon: KeyRound, href: '/wavve-si/modules/digital-asset-rights/licenses', color: 'text-emerald-400' },
    { label: 'Rights Registered', value: stats.rights, icon: ShieldCheck, href: '/wavve-si/modules/digital-asset-rights/rights', color: 'text-amber-400' },
    { label: 'Collections', value: stats.collections, icon: Layers, href: '/wavve-si/modules/digital-asset-rights/collections', color: 'text-indigo-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-fuchsia-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/digital-asset-rights/assets/new" className="p-4 rounded-xl bg-fuchsia-900/10 border border-fuchsia-800/30 hover:bg-fuchsia-900/20 transition-colors">
            <div className="font-bold text-sm">Register Asset</div>
            <div className="text-xs text-neutral-500 mt-1">Add an image, video, or doc</div>
          </Link>
          <Link href="/wavve-si/modules/digital-asset-rights/licenses/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Issue License</div>
            <div className="text-xs text-neutral-500 mt-1">Grant usage rights</div>
          </Link>
          <Link href="/wavve-si/modules/digital-asset-rights/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Browse Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Gallery, Video, Brand, Docs</div>
          </Link>
        </div>
      </div>
    </div>
  )
}