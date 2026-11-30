'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, AlertCircle, PlayCircle, Trash2, ListChecks } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function WorkflowDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [wf, setWf] = useState<any>(null)
  const [steps, setSteps] = useState<any[]>([])
  const [recent, setRecent] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const r = await authedFetch('/api/wavve-si/workflow/definitions/' + params.id)
      if (!r.ok) throw new Error('Not found')
      const j = await r.json(); setWf(j.workflow); setSteps(j.steps || []); setRecent(j.recentInstances || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function setStatus(s: string) {
    setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/workflow/definitions/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: s }) })
      if (!r.ok) throw new Error('Failed'); await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  async function del() {
    if (!confirm('Delete this workflow? Only possible if no active instances.')) return
    setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/workflow/definitions/' + params.id, { method: 'DELETE' })
      if (!r.ok) { const j = await r.json(); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/workflow-automation/workflows')
    } catch (e: any) { setError(e.message); setBusy(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-indigo-500" /></div>
  if (error || !wf) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/workflow-automation/workflows" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{wf.name}</h2><p className="text-sm text-neutral-500">{wf.category} · {wf.status} · {wf.triggerType}</p></div>
        {wf.status === 'DRAFT' && <button onClick={() => setStatus('ACTIVE')} disabled={busy} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><PlayCircle className="w-4 h-4" /> Activate</button>}
        {wf.status === 'ACTIVE' && <button onClick={() => setStatus('ARCHIVED')} disabled={busy} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm disabled:opacity-50">Archive</button>}
        <button onClick={del} disabled={busy} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><Trash2 className="w-4 h-4" /> Delete</button>
      </div>

      {wf.description && <div className="mb-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 text-sm">{wf.description}</div>}

      <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><ListChecks className="w-4 h-4 text-indigo-500" /> Steps ({steps.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-6">
        {steps.length === 0 ? <div className="text-center text-neutral-500 py-4 text-sm">No steps defined</div> : steps.map((s, i) => (
          <div key={s.id} className="flex items-center gap-3 py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800">
            <span className="w-8 h-8 rounded-full bg-indigo-900/20 text-indigo-400 flex items-center justify-center text-xs font-bold">{s.stepOrder}</span>
            <div className="flex-1"><div className="font-bold text-sm">{s.name}</div><div className="text-xs text-neutral-500">{s.stepType}{s.approverRole ? ' · ' + s.approverRole : ''}</div></div>
          </div>
        ))}
      </div>

      <h3 className="text-sm font-bold mb-3">Recent Instances ({recent.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-2">Status</th><th className="px-4 py-2">Started</th></tr></thead>
          <tbody>
            {recent.length === 0 && <tr><td colSpan={2} className="px-4 py-6 text-center text-neutral-500 text-xs">No instances yet</td></tr>}
            {recent.map(i => (
              <tr key={i.id} onClick={() => router.push('/wavve-si/modules/workflow-automation/instances/' + i.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-2"><span className="px-2 py-1 rounded text-xs font-bold bg-neutral-800/40 text-neutral-300">{i.status}</span></td>
                <td className="px-4 py-2 text-neutral-500 text-xs">{new Date(i.startedAt).toLocaleString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}