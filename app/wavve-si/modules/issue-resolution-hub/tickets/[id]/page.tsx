'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Send, MessageSquare, Clock, History } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const SC: Record<string, string> = { OPEN: 'bg-red-900/20 text-red-400', IN_PROGRESS: 'bg-sky-900/20 text-sky-400', WAITING_CUSTOMER: 'bg-amber-900/20 text-amber-400', RESOLVED: 'bg-green-900/20 text-green-400', CLOSED: 'bg-neutral-800/40 text-neutral-400', CANCELLED: 'bg-neutral-800/40 text-neutral-500' }
export default function TicketDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentInternal, setCommentInternal] = useState(false)
  const [commentAuthor, setCommentAuthor] = useState('')
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/issues/tickets/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function setStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/issues/tickets/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  async function postComment() {
    if (!commentText.trim() || !commentAuthor.trim()) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/issues/tickets/' + params.id + '/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ author: commentAuthor.trim(), body: commentText.trim(), isInternal: commentInternal }) })
      if (r.ok) { setCommentText(''); await load() }
    } finally { setPosting(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-red-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { ticket: t, comments, sla, activities } = data
  const overdue = sla && !['RESOLVED','CLOSED','CANCELLED'].includes(t.status) && new Date(sla.dueAt).getTime() < Date.now()
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/issue-resolution-hub/tickets" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{t.ticketNumber} — {t.subject}</h2><p className="text-sm text-neutral-500 mt-1">{t.categoryName || '—'} · {t.priority} · {t.status}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <Info label="Reporter" value={t.reporterName || '—'} />
        <Info label="Assignee" value={t.assigneeName || '—'} />
        <Info label="Module" value={t.moduleSource || '—'} />
        <Info label="SLA" value={sla ? (overdue ? '⚠ BREACHED (' + new Date(sla.dueAt).toLocaleDateString('en-GB') + ')' : 'Due ' + new Date(sla.dueAt).toLocaleDateString('en-GB')) : '—'} />
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['OPEN','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED','CANCELLED'].map(st => <button key={st} onClick={() => setStatus(st)} disabled={saving || t.status === st} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (t.status === st ? 'bg-red-600 text-white border-red-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{st}</button>)}
      </div>
      {t.description && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Description</h3><p className="text-sm whitespace-pre-wrap">{t.description}</p></div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-sky-500" /> Comments ({comments.length})</h3>
          {comments.length === 0 ? <div className="text-sm text-neutral-500 py-2">No comments yet</div> : comments.map((c: any) => (
            <div key={c.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs">
              <div className="flex items-center gap-2"><span className="font-bold">{c.author}</span>{c.isInternal && <span className="px-1.5 py-0.5 rounded bg-amber-900/20 text-amber-400 text-[10px]">internal</span>}<span className="ml-auto text-neutral-500">{new Date(c.createdAt).toLocaleString('en-GB')}</span></div>
              <div className="text-neutral-300 mt-1 whitespace-pre-wrap">{c.body}</div>
            </div>
          ))}
          <div className="mt-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
            <input placeholder="Your name" value={commentAuthor} onChange={e => setCommentAuthor(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <textarea placeholder="Add comment…" value={commentText} onChange={e => setCommentText(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
            <div className="flex items-center gap-2"><label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={commentInternal} onChange={e => setCommentInternal(e.target.checked)} /> Internal note</label><button onClick={postComment} disabled={posting || !commentText.trim() || !commentAuthor.trim()} className="ml-auto px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50">{posting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />} Post</button></div>
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><History className="w-4 h-4 text-purple-500" /> Activity ({activities.length})</h3>
          {activities.length === 0 ? <div className="text-sm text-neutral-500 py-2">No activity</div> : activities.slice(0, 15).map((a: any) => (
            <div key={a.id} className="py-1.5 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs">
              <span className="font-bold">{a.action}</span>
              {a.fromValue && a.toValue && <span className="text-neutral-500"> {a.fromValue} → {a.toValue}</span>}
              {a.note && <span className="text-neutral-500"> · {a.note}</span>}
              <span className="ml-auto float-right text-neutral-500">{new Date(a.createdAt).toLocaleString('en-GB')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}