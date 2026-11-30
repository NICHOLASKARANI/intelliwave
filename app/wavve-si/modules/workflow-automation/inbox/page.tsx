'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Inbox, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function InboxPage() {
  const router = useRouter()
  const [items, setItems] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [role, setRole] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/workflow/inbox'); const j = await r.json(); setItems(j.inbox || []); setRole(j.role || '') } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  const eligible = items.filter(i => !i.requiredRole || i.requiredRole === role)
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Inbox className="w-5 h-5 text-amber-500" /> My Inbox</h2><p className="text-sm text-neutral-500 mt-1">Items awaiting your action · role: {role || '—'}</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Workflow</th><th className="px-4 py-3">Step</th><th className="px-4 py-3">Required Role</th><th className="px-4 py-3">Started</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && eligible.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" /> All caught up!</td></tr>}
            {!loading && eligible.map(i => (
              <tr key={i.id} onClick={() => router.push('/wavve-si/modules/workflow-automation/instances/' + i.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-bold">{i.workflowName}</td>
                <td className="px-4 py-3 text-neutral-500">{i.currentStepName || '—'}</td>
                <td className="px-4 py-3 text-xs font-mono">{i.requiredRole || 'any'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{new Date(i.startedAt).toLocaleString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}