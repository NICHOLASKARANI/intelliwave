'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Cpu, FlaskConical, AlertTriangle, MessageSquare, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function AiDashboard() {
  const [stats, setStats] = useState({ models: 0, evals: 0, incidents: 0, prompts: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/ai-governance/models?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/ai-governance/evaluations').then(r => r.json()),
      authedFetch('/api/wavve-si/ai-governance/incidents?status=OPEN').then(r => r.json()),
      authedFetch('/api/wavve-si/ai-governance/prompts?flagged=true').then(r => r.json()),
    ]).then(([m, e, i, p]) => {
      setStats({ models: m.total || 0, evals: (e.evaluations || []).length, incidents: (i.incidents || []).length, prompts: (p.prompts || []).length })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Models', value: stats.models, icon: Cpu, href: '/wavve-si/modules/ai-governance/models', color: 'text-violet-400' },
    { label: 'Evaluations', value: stats.evals, icon: FlaskConical, href: '/wavve-si/modules/ai-governance/evaluations', color: 'text-emerald-400' },
    { label: 'Open Incidents', value: stats.incidents, icon: AlertTriangle, href: '/wavve-si/modules/ai-governance/incidents', color: 'text-red-400' },
    { label: 'Flagged Prompts', value: stats.prompts, icon: MessageSquare, href: '/wavve-si/modules/ai-governance/prompts', color: 'text-amber-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-violet-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/ai-governance/models/new" className="p-4 rounded-xl bg-violet-900/10 border border-violet-800/30 hover:bg-violet-900/20 transition-colors"><div className="font-bold text-sm">Register Model</div><div className="text-xs text-neutral-500 mt-1">Add a new AI model</div></Link>
          <Link href="/wavve-si/modules/ai-governance/incidents" className="p-4 rounded-xl bg-red-900/10 border border-red-800/30 hover:bg-red-900/20 transition-colors"><div className="font-bold text-sm">File Incident</div><div className="text-xs text-neutral-500 mt-1">Log a governance issue</div></Link>
          <Link href="/wavve-si/modules/ai-governance/templates" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors"><div className="font-bold text-sm">Browse Templates</div><div className="text-xs text-neutral-500 mt-1">LLM, Vision, Recommender, Classifier</div></Link>
        </div>
      </div>
    </div>
  )
}