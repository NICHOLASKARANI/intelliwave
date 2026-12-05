'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Vote, ListChecks, Users, UserCheck, Loader2, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function VotingDashboard() {
  const [s, setS] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { authedFetch('/api/wavve-si/voting/stats').then(r => r.json()).then(setS).catch(() => {}).finally(() => setLoading(false)) }, [])
  const cards = [
    { label: 'Elections', value: s?.electionsTotal ?? '—', sub: `${s?.electionsOpen ?? 0} open`, icon: ListChecks, href: '/wavve-si/modules/voting-elections/elections', color: 'text-indigo-400' },
    { label: 'Voters', value: s?.votersTotal ?? '—', sub: `${s?.votersVoted ?? 0} voted`, icon: Users, href: '/wavve-si/modules/voting-elections/voters', color: 'text-sky-400' },
    { label: 'Candidates', value: s?.candidatesTotal ?? '—', sub: 'active', icon: UserCheck, href: '/wavve-si/modules/voting-elections/candidates', color: 'text-emerald-400' },
    { label: 'Votes Cast', value: s?.votesCast ?? '—', sub: 'total cast', icon: Vote, href: '/wavve-si/modules/voting-elections/results', color: 'text-purple-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Vote className="w-5 h-5 text-indigo-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/voting-elections/elections/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">New Election</div>
            <div className="text-xs text-neutral-500 mt-1">Create an election</div>
          </Link>
          <Link href="/wavve-si/modules/voting-elections/voters/new" className="p-4 rounded-xl bg-sky-900/10 border border-sky-800/30 hover:bg-sky-900/20 transition-colors">
            <div className="font-bold text-sm">Register Voter</div>
            <div className="text-xs text-neutral-500 mt-1">Add voter to roll</div>
          </Link>
          <Link href="/wavve-si/modules/voting-elections/templates" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Templates</div>
            <div className="text-xs text-neutral-500 mt-1">SACCO, AGM, Student Council</div>
          </Link>
        </div>
      </div>
    </div>
  )
}