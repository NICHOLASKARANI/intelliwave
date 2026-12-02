'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Layers, MapPin, BarChart3, Upload, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function GisDashboard() {
  const [stats, setStats] = useState({ layers: 0, features: 0, analyses: 0, imports: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/gis/layers?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/gis/features').then(r => r.json()),
      authedFetch('/api/wavve-si/gis/analysis').then(r => r.json()),
    ]).then(([l, f, a]) => {
      setStats({ layers: l.total || 0, features: (f.features || []).length, analyses: (a.analyses || []).length, imports: 0 })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Layers', value: stats.layers, icon: Layers, href: '/wavve-si/modules/gis-geospatial/layers', color: 'text-lime-400' },
    { label: 'Features', value: stats.features, icon: MapPin, href: '/wavve-si/modules/gis-geospatial/layers', color: 'text-emerald-400' },
    { label: 'Analyses Run', value: stats.analyses, icon: BarChart3, href: '/wavve-si/modules/gis-geospatial/analysis', color: 'text-teal-400' },
    { label: 'Imports', value: stats.imports, icon: Upload, href: '/wavve-si/modules/gis-geospatial/import', color: 'text-cyan-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-lime-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/gis-geospatial/layers/new" className="p-4 rounded-xl bg-lime-900/10 border border-lime-800/30 hover:bg-lime-900/20 transition-colors">
            <div className="font-bold text-sm">New Layer</div><div className="text-xs text-neutral-500 mt-1">Create a geometry layer</div>
          </Link>
          <Link href="/wavve-si/modules/gis-geospatial/import" className="p-4 rounded-xl bg-cyan-900/10 border border-cyan-800/30 hover:bg-cyan-900/20 transition-colors">
            <div className="font-bold text-sm">Import GeoJSON</div><div className="text-xs text-neutral-500 mt-1">Bulk import features</div>
          </Link>
          <Link href="/wavve-si/modules/gis-geospatial/templates" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Browse Templates</div><div className="text-xs text-neutral-500 mt-1">Counties, Wards, Land, Delivery</div>
          </Link>
        </div>
      </div>
    </div>
  )
}