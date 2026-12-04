'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Users, Folder, FileText, Wallet, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function WelfareDashboard() {
  const [stats, setStats] = useState({ beneficiaries: 0, programs: 0, pendingApps: 0, pendingDisb: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/social-welfare/beneficiaries?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/social-welfare/programs').then(r => r.json()),
      authedFetch('/api/wavve-si/social-welfare/applications?status=PENDING').then(r => r.json()),
      authedFetch('/api/wavve-si/social-welfare/disbursements?status=PENDING').then(r => r.json()),
    ]).then(([b, p, a, d]) => {
      setStats({ beneficiaries: b.total || 0, programs: (p.programs || []).length, pendingApps: (a.applications || []).length, pendingDisb: (d.disbursements || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Beneficiaries', value: stats.beneficiaries, icon: Users, href: '/wavve-si/modules/social-welfare/beneficiaries', color: 'text-rose-400' },
    { label: 'Programs', value: stats.programs, icon: Folder, href: '/wavve-si/modules/social-welfare/programs', color: 'text-emerald-400' },
    { label: 'Pending Applications', value: stats.pendingApps, icon: FileText, href: '/wavve-si/modules/social-welfare/applications', color: 'text-amber-400' },
    { label: 'Pending Disbursements', value: stats.pendingDisb, icon: Wallet, href: '/wavve-si/modules/social-welfare/disbursements', color: 'text-teal-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-rose-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/social-welfare/beneficiaries/new" className="p-4 rounded-xl bg-rose-900/10 border border-rose-800/30 hover:bg-rose-900/20 transition-colors"><div className="font-bold text-sm">Register Beneficiary</div><div className="text-xs text-neutral-500 mt-1">Add a person</div></Link>
          <Link href="/wavve-si/modules/social-welfare/applications/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors"><div className="font-bold text-sm">New Application</div><div className="text-xs text-neutral-500 mt-1">Apply for a program</div></Link>
          <Link href="/wavve-si/modules/social-welfare/disbursements/new" className="p-4 rounded-xl bg-teal-900/10 border border-teal-800/30 hover:bg-teal-900/20 transition-colors"><div className="font-bold text-sm">Create Disbursement</div><div className="text-xs text-neutral-500 mt-1">Send a payment</div></Link>
        </div>
      </div>
    </div>
  )
}