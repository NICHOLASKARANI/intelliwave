'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Dumbbell, Users, Calendar, CheckSquare, DollarSign, AlertTriangle, Loader2, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function GymDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/gym/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Members', value: s?.activeMembers ?? 'â€”', sub: `${s?.membershipsExpiringSoon ?? 0} expiring soon`, icon: Users, href: '/wavve-si/modules/fitness-gym/members', color: 'text-orange-400' },
    { label: 'Classes Today', value: s?.classesToday ?? 'â€”', sub: 'scheduled', icon: Calendar, href: '/wavve-si/modules/fitness-gym/classes', color: 'text-pink-400' },
    { label: 'Check-ins Today', value: s?.checkinsToday ?? 'â€”', sub: 'visitors', icon: CheckSquare, href: '/wavve-si/modules/fitness-gym/attendance', color: 'text-cyan-400' },
    { label: 'Revenue (Month)', value: s?.revenueMonthKes != null ? 'KES ' + Number(s.revenueMonthKes).toFixed(0) : 'â€”', sub: 'paid memberships', icon: DollarSign, href: '/wavve-si/modules/fitness-gym/memberships', color: 'text-emerald-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-orange-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/fitness-gym/members/new" className="p-4 rounded-xl bg-orange-900/10 border border-orange-800/30 hover:bg-orange-900/20 transition-colors">
            <div className="font-bold text-sm">Add Member</div>
            <div className="text-xs text-neutral-500 mt-1">Register a new member</div>
          </Link>
          <Link href="/wavve-si/modules/fitness-gym/classes" className="p-4 rounded-xl bg-pink-900/10 border border-pink-800/30 hover:bg-pink-900/20 transition-colors">
            <div className="font-bold text-sm">Schedule Class</div>
            <div className="text-xs text-neutral-500 mt-1">Add to class schedule</div>
          </Link>
          <Link href="/wavve-si/modules/fitness-gym/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Boutique, 24/7, Yoga, CrossFit</div>
          </Link>
        </div>
      </div>
    </div>
  )
}