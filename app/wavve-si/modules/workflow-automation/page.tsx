'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Workflow, ListChecks, Inbox, Layers, Plus, FileSpreadsheet } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function WorkflowDashboardPage() {
  const [stats, setStats] = useState({ active: 0, running: 0, inbox: 0, forms: 0, templates: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/workflow/definitions?status=ACTIVE&limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/workflow/instances?status=IN_PROGRESS&limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/workflow/inbox').then(r => r.json()),
      authedFetch('/api/wavve-si/workflow/forms').then(r => r.json()),
      authedFetch('/api/wavve-si/workflow/templates').then(r => r.json()),
    ]).then(([defs, insts, inbox, forms, tpls]) => {
      setStats({
        active: defs.total || 0,
        running: insts.total || 0,
        inbox: (inbox.inbox || []).length,
        forms: (forms.forms || []).length,
        templates: ((tpls.systemTemplates || []).length + (tpls.customTemplates || []).length),
      })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Active Workflows', value: stats.active, icon: ListChecks, href: '/wavve-si/modules/workflow-automation/workflows?status=ACTIVE', color: 'text-indigo-400' },
    { label: 'Running Instances', value: stats.running, icon: Workflow, href: '/wavve-si/modules/workflow-automation/instances?status=IN_PROGRESS', color: 'text-emerald-400' },
    { label: 'My Inbox', value: stats.inbox, icon: Inbox, href: '/wavve-si/modules/workflow-automation/inbox', color: 'text-amber-400' },
    { label: 'Forms', value: stats.forms, icon: FileSpreadsheet, href: '/wavve-si/modules/workflow-automation/forms', color: 'text-blue-400' },
    { label: 'Templates', value: stats.templates, icon: Layers, href: '/wavve-si/modules/workflow-automation/templates', color: 'text-purple-400' },
  ]

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-indigo-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/workflow-automation/workflows/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">New Workflow</div>
            <div className="text-xs text-neutral-500 mt-1">Design a workflow from scratch</div>
          </Link>
          <Link href="/wavve-si/modules/workflow-automation/forms/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">New Form</div>
            <div className="text-xs text-neutral-500 mt-1">Define a reusable form</div>
          </Link>
          <Link href="/wavve-si/modules/workflow-automation/templates" className="p-4 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:bg-purple-900/20 transition-colors">
            <div className="font-bold text-sm">Browse Templates</div>
            <div className="text-xs text-neutral-500 mt-1">Start from a proven template</div>
          </Link>
        </div>
      </div>
    </div>
  )
}