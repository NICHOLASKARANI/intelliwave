'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Sprout, Tractor, Leaf, Calendar, Wheat, Loader2, Plus, ShoppingCart } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AgriDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { authedFetch('/api/wavve-si/agri/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false)) }, [])
  const cards = [
    { label: 'Active Farms', value: s?.activeFarms ?? '—', sub: `${s?.totalFields ?? 0} fields`, icon: Tractor, href: '/wavve-si/modules/agriculture-agribusiness/farms', color: 'text-lime-400' },
    { label: 'Active Plantings', value: s?.activePlantings ?? '—', sub: `${s?.upcomingHarvests ?? 0} harvests in 14d`, icon: Calendar, href: '/wavve-si/modules/agriculture-agribusiness/plantings', color: 'text-emerald-400' },
    { label: 'Livestock', value: s?.livestockCount ?? '—', sub: 'head count', icon: Leaf, href: '/wavve-si/modules/agriculture-agribusiness/livestock', color: 'text-amber-400' },
    { label: 'Sales (Month)', value: s?.monthSalesKes != null ? 'KES ' + Number(s.monthSalesKes).toFixed(0) : '—', sub: `Inputs: KES ${s?.monthInputsKes != null ? Number(s.monthInputsKes).toFixed(0) : 0}`, icon: ShoppingCart, href: '/wavve-si/modules/agriculture-agribusiness/sales', color: 'text-sky-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => { const Icon = c.icon; return (
          <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
            <Icon className={`w-6 h-6 ${c.color} mb-3`} />
            <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
            <div className="text-2xl font-bold font-mono">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : c.value}</div>
            <div className="text-[10px] text-neutral-500 mt-1">{c.sub}</div>
          </Link>
        )})}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Sprout className="w-5 h-5 text-lime-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/agriculture-agribusiness/farms/new" className="p-4 rounded-xl bg-lime-900/10 border border-lime-800/30 hover:bg-lime-900/20 transition-colors">
            <div className="font-bold text-sm">Register Farm</div>
            <div className="text-xs text-neutral-500 mt-1">Add new farm to portfolio</div>
          </Link>
          <Link href="/wavve-si/modules/agriculture-agribusiness/plantings/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">New Planting</div>
            <div className="text-xs text-neutral-500 mt-1">Record planting cycle</div>
          </Link>
          <Link href="/wavve-si/modules/agriculture-agribusiness/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Maize, Coffee, Dairy, Vegetables</div>
          </Link>
        </div>
      </div>
    </div>
  )
}