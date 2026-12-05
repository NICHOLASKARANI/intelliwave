'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus, Send, Clock, User, Phone, Mail, FileCheck } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const VALID_STATUSES = ['PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'RESOLVED', 'CLOSED', 'CANCELLED']
const STATUS_COLORS: Record<string,string> = {
  PENDING: 'bg-amber-900/20 text-amber-400 border-amber-800/40',
  IN_REVIEW: 'bg-blue-900/20 text-blue-400 border-blue-800/40',
  APPROVED: 'bg-green-900/20 text-green-400 border-green-800/40',
  REJECTED: 'bg-red-900/20 text-red-400 border-red-800/40',
  RESOLVED: 'bg-emerald-900/20 text-emerald-400 border-emerald-800/40',
  CLOSED: 'bg-neutral-900/20 text-neutral-400 border-neutral-800/40',
  CANCELLED: 'bg-neutral-900/20 text-neutral-400 border-neutral-800/40',
}

export default function CaseDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [newStatus, setNewStatus] = useState('')
  const [newNote, setNewNote] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/citizen-services/cases/' + params.id); if (!res.ok) throw new Error('Not found'); setData(await res.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus() {
    if (!newStatus) return
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/citizen-services/cases/' + params.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, addUpdate: newNote.trim() || null }),
      })
      if (res.ok) { setNewStatus(''); setNewNote(''); await load() }
    } catch {} finally { setSaving(false) }
  }

  async function addNote() {
    if (!newNote.trim()) return
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/citizen-services/cases/' + params.id + '/updates', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newNote.trim(), updateType: 'NOTE' }),
      })
      if (res.ok) { setNewNote(''); await load() }
    } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-slate-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/citizen-services/cases" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const c = data.case
  const isOverdue = c.dueAt && new Date(c.dueAt) < new Date() && !['RESOLVED','CLOSED','CANCELLED'].includes(c.status)

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/citizen-services/cases" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1">
          <h2 className="text-xl font-bold">{c.title}</h2>
          <p className="text-sm text-neutral-500 mt-1">{c.caseNumber} · {c.caseType} · {c.priority}</p>
        </div>
        <span className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (STATUS_COLORS[c.status] || '')}>{c.status.replace('_',' ')}</span>
      </div>

      {isOverdue && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> <span><strong>OVERDUE</strong> — Due {new Date(c.dueAt).toLocaleString('en-GB')}</span></div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <InfoCard icon={User} label="Applicant" value={c.applicantName} sub={c.applicantIdNumber || ''} />
        <InfoCard icon={Phone} label="Phone" value={c.applicantPhone || '—'} sub="" />
        <InfoCard icon={Mail} label="Email" value={c.applicantEmail || '—'} sub="" />
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4">
        <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><FileCheck className="w-4 h-4 text-slate-500" /> Case Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Row label="Department" value={c.department || '—'} />
          <Row label="Assigned To" value={c.assignedToName || 'Unassigned'} />
          <Row label="SLA Hours" value={c.slaHours ? `${c.slaHours} hours` : '—'} />
          <Row label="Due At" value={c.dueAt ? new Date(c.dueAt).toLocaleString('en-GB') : '—'} />
          {c.description && <div className="md:col-span-2"><p className="text-xs uppercase text-neutral-500 mb-1">Description</p><p className="text-sm">{c.description}</p></div>}
          {c.resolutionNotes && <div className="md:col-span-2"><p className="text-xs uppercase text-neutral-500 mb-1">Resolution</p><p className="text-sm text-green-400">{c.resolutionNotes}</p></div>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Clock className="w-4 h-4 text-blue-500" /> Update Status</h3>
          <div className="space-y-2">
            <select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">
              <option value="">Select new status...</option>
              {VALID_STATUSES.filter(s => s !== c.status).map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
            </select>
            <textarea value={newNote} onChange={e => setNewNote(e.target.value)} rows={2} placeholder="Optional note attached to status change" className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" />
            <button onClick={changeStatus} disabled={saving || !newStatus} className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-50">{saving ? 'Updating...' : 'Update Status'}</button>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Send className="w-4 h-4 text-emerald-500" /> Add Note</h3>
          <textarea value={newNote} onChange={e => setNewNote(e.target.value)} rows={3} placeholder="Add a timeline note..." className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none mb-2" />
          <button onClick={addNote} disabled={saving || !newNote.trim()} className="w-full px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-50">{saving ? 'Adding...' : 'Add Note'}</button>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 mt-6">
        <h3 className="font-bold text-sm mb-3">Timeline ({data.updates.length})</h3>
        {data.updates.length === 0 ? <p className="text-xs text-neutral-500">No updates yet</p> : (
          <div className="space-y-2">
            {data.updates.map((u: any) => (
              <div key={u.id} className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-100 dark:border-neutral-800/50">
                <div className="flex items-center justify-between mb-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900/20 text-slate-400">{u.updateType}</span>
                  <span className="text-xs text-neutral-500">{new Date(u.createdAt).toLocaleString('en-GB')}</span>
                </div>
                <p className="text-sm">{u.content}</p>
                {u.newStatus && u.oldStatus && <p className="text-xs text-neutral-500 mt-1">Status: {u.oldStatus} → {u.newStatus}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function InfoCard({ icon: Icon, label, value, sub }: any) {
  return (
    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <div className="flex items-center gap-2 mb-1"><Icon className="w-4 h-4 text-slate-500" /><span className="text-xs uppercase text-neutral-500 font-bold">{label}</span></div>
      <div className="text-sm font-medium">{value}</div>
      {sub && <div className="text-xs text-neutral-500 mt-0.5">{sub}</div>}
    </div>
  )
}
function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}