'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2, XCircle, MessageSquare, Ban } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function InstanceDetailPage({ params }: { params: { id: string } }) {
  const [inst, setInst] = useState<any>(null); const [actions, setActions] = useState<any[]>([]); const [steps, setSteps] = useState<any[]>([])
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [comment, setComment] = useState('')

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/workflow/instances/' + params.id); if (!r.ok) throw new Error('Not found'); const j = await r.json(); setInst(j.instance); setActions(j.actions || []); setSteps(j.steps || []) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function act(a: string) {
    setBusy(true); setError('')
    try { const r = await authedFetch('/api/wavve-si/workflow/instances/' + params.id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: a, comment: comment.trim() || null }) }); if (!r.ok) { const j = await r.json(); throw new Error(j.error || 'Failed') } setComment(''); await load() }
    catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (error && !inst) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error}</div>
  if (!inst) return <div className="text-neutral-500">Not found</div>

  const running = inst.status === 'IN_PROGRESS'

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/workflow-automation/instances" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{inst.workflowName}</h2><p className="text-sm text-neutral-500 mt-1">{inst.status} · Step {inst.currentStepOrder}</p></div>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <h3 className="text-sm font-bold mb-3">Steps</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-6">
        {steps.map(s => {
          const done = s.stepOrder < inst.currentStepOrder
          const current = s.stepOrder === inst.currentStepOrder && running
          return (
            <div key={s.id} className="flex items-center gap-3 py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800">
              <span className={'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ' + (done ? 'bg-emerald-900/30 text-emerald-400' : current ? 'bg-amber-900/30 text-amber-400' : 'bg-neutral-800/40 text-neutral-500')}>{s.stepOrder}</span>
              <div className="flex-1"><div className="font-bold text-sm">{s.name}</div><div className="text-xs text-neutral-500">{s.stepType}{s.approverRole ? ' · ' + s.approverRole : ''}</div></div>
              {done && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              {current && <span className="text-xs font-bold text-amber-400">Current</span>}
            </div>
          )
        })}
      </div>

      <h3 className="text-sm font-bold mb-3">Audit Trail ({actions.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-6">
        {actions.length === 0 && <div className="text-center text-neutral-500 py-4 text-sm">No actions</div>}
        {actions.map(a => (
          <div key={a.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center gap-2 text-sm"><span className="font-bold">{a.actorName || 'System'}</span><span className="text-xs px-1.5 py-0.5 rounded bg-neutral-800/40 text-neutral-300 font-mono">{a.actionType}</span><span className="ml-auto text-xs text-neutral-500">{new Date(a.createdAt).toLocaleString('en-GB')}</span></div>
            {a.comment && <div className="text-xs text-neutral-400 mt-1 pl-2 border-l-2 border-neutral-700">{a.comment}</div>}
          </div>
        ))}
      </div>

      {running && (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <textarea value={comment} onChange={e => setComment(e.target.value)} rows={2} placeholder="Optional comment…" className="w-full px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none mb-3" />
          <div className="flex gap-2">
            <button onClick={() => act('APPROVE')} disabled={busy} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><CheckCircle2 className="w-4 h-4" /> Approve</button>
            <button onClick={() => act('REJECT')} disabled={busy} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><XCircle className="w-4 h-4" /> Reject</button>
            <button onClick={() => act('COMMENT')} disabled={busy} className="px-4 py-2 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50"><MessageSquare className="w-4 h-4" /> Comment</button>
            <button onClick={() => act('CANCEL')} disabled={busy} className="ml-auto px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold text-sm flex items-center gap-2 disabled:opacity-50"><Ban className="w-4 h-4" /> Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}