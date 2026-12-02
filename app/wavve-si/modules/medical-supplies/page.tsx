'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, FileText, Thermometer, AlertTriangle, ScanBarcode } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function MedSuppliesDashboard() {
  const [stats, setStats] = useState({ tenders: 0, coldChain: 0, recalls: 0, lotTraces: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/medical-supplies/tenders').then(r => r.json()),
      authedFetch('/api/wavve-si/medical-supplies/cold-chain').then(r => r.json()),
      authedFetch('/api/wavve-si/medical-supplies/recalls').then(r => r.json()),
      authedFetch('/api/wavve-si/medical-supplies/lot-trace').then(r => r.json()),
    ]).then(([t, c, r, l]) => setStats({
      tenders: (t.tenders || []).length,
      coldChain: (c.logs || []).length,
      recalls: (r.recalls || []).length,
      lotTraces: (l.traces || []).length,
    })).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Tenders', value: stats.tenders, icon: FileText, href: '/wavve-si/modules/medical-supplies/tenders', color: 'text-teal-400' },
    { label: 'Cold-chain Readings', value: stats.coldChain, icon: Thermometer, href: '/wavve-si/modules/medical-supplies/cold-chain', color: 'text-blue-400' },
    { label: 'Active Recalls', value: stats.recalls, icon: AlertTriangle, href: '/wavve-si/modules/medical-supplies/recalls', color: 'text-amber-400' },
    { label: 'Lot Traces', value: stats.lotTraces, icon: ScanBarcode, href: '/wavve-si/modules/medical-supplies/lot-trace', color: 'text-emerald-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Package className="w-5 h-5 text-teal-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/wavve-si/modules/medical-supplies/tenders/new" className="p-4 rounded-xl bg-teal-900/10 border border-teal-800/30 hover:bg-teal-900/20 transition-colors">
            <div className="font-bold text-sm">New Tender</div><div className="text-xs text-neutral-500 mt-1">Publish a tender</div>
          </Link>
          <Link href="/wavve-si/modules/medical-supplies/cold-chain/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Log Temperature</div><div className="text-xs text-neutral-500 mt-1">Cold-chain reading</div>
          </Link>
          <Link href="/wavve-si/modules/medical-supplies/recalls/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Initiate Recall</div><div className="text-xs text-neutral-500 mt-1">Report product recall</div>
          </Link>
          <Link href="/wavve-si/modules/medical-supplies/lot-trace/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Track Lot</div><div className="text-xs text-neutral-500 mt-1">Batch traceability</div>
          </Link>
        </div>
      </div>
    </div>
  )
}