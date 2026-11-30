'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Pill, ClipboardList, ShieldAlert, Package, FileText, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function PharmacyDashboard() {
  const [stats, setStats] = useState({ prescriptions: 0, controlled: 0, batches: 0, claims: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/pharmacy/prescriptions?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/pharmacy/controlled-log').then(r => r.json()),
      authedFetch('/api/wavve-si/pharmacy/batches').then(r => r.json()),
      authedFetch('/api/wavve-si/pharmacy/insurance/claims').then(r => r.json()),
    ]).then(([rx, cdl, batch, claims]) => {
      setStats({
        prescriptions: rx.total || 0,
        controlled: (cdl.logs || []).length,
        batches: (batch.batches || []).length,
        claims: (claims.claims || []).length,
      })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Prescriptions', value: stats.prescriptions, icon: ClipboardList, href: '/wavve-si/modules/pharmacy/prescriptions', color: 'text-emerald-400' },
    { label: 'Controlled Drug Logs', value: stats.controlled, icon: ShieldAlert, href: '/wavve-si/modules/pharmacy/controlled-log', color: 'text-amber-400' },
    { label: 'Tracked Batches', value: stats.batches, icon: Package, href: '/wavve-si/modules/pharmacy/batches', color: 'text-blue-400' },
    { label: 'Insurance Claims', value: stats.claims, icon: FileText, href: '/wavve-si/modules/pharmacy/insurance', color: 'text-purple-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Pill className="w-5 h-5 text-emerald-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Link href="/wavve-si/modules/pharmacy/prescriptions/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">New Prescription</div>
            <div className="text-xs text-neutral-500 mt-1">Record a new patient prescription</div>
          </Link>
          <Link href="/wavve-si/modules/pharmacy/insurance/policies/new" className="p-4 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:bg-purple-900/20 transition-colors">
            <div className="font-bold text-sm">Register Insurance Policy</div>
            <div className="text-xs text-neutral-500 mt-1">Link patient to insurer</div>
          </Link>
        </div>
      </div>
    </div>
  )
}