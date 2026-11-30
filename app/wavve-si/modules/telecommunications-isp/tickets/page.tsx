'use client'
import { useEffect, useState } from 'react'
import { AlertTriangle, Plus, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const PRI: Record<string,string> = { URGENT:'bg-red-900/20 text-red-400', HIGH:'bg-amber-900/20 text-amber-400', NORMAL:'bg-blue-900/20 text-blue-400', LOW:'bg-neutral-900/20 text-neutral-400' }

export default function TicketsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [subs, setSubs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ subject: '', description: '', subscriberId: '', category: 'GENERAL', priority: 'NORMAL' })

  async function load() {
    setLoading(true); setError('')
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/isp/tickets').then(r=>r.json()),
        authedFetch('/api/wavve-si/isp/subscribers').then(r=>r.json()),
      ])
      setRows(a.tickets || []); setSubs(b.subscribers || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!form.subject.trim()) { setError('Subject required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/isp/tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setForm({ subject: '', description: '', subscriberId: '', category: 'GENERAL', priority: 'NORMAL' })
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function changeStatus(id: string, status: string) {
    try {
      await authedFetch('/api/wavve-si/isp/tickets', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) })
      await load()
    } catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-amber-500" /> Network Tickets</h2>
          <p className="text-sm text-neutral-500 mt-1">Faults, outages, install requests</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Ticket
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
          <h3 className="text-sm font-bold">New Ticket</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Subject *" value={form.subject} onChange={e=>setForm({...form, subject:e.target.value})} className="md:col-span-2 px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={form.subscriberId} onChange={e=>setForm({...form, subscriberId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">— No specific subscriber —</option>
              {subs.map((s:any) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
            </select>
            <select value={form.category} onChange={e=>setForm({...form, category:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="GENERAL">General</option>
              <option value="FAULT">Fault</option>
              <option value="OUTAGE">Outage</option>
              <option value="INSTALL">Installation</option>
              <option value="BILLING">Billing</option>
            </select>
            <select value={form.priority} onChange={e=>setForm({...form, priority:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="LOW">Low</option><option value="NORMAL">Normal</option><option value="HIGH">High</option><option value="URGENT">Urgent</option>
            </select>
            <textarea placeholder="Description" value={form.description} onChange={e=>setForm({...form, description:e.target.value})} rows={2} className="md:col-span-2 px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Subject</th><th className="px-4 py-3">Subscriber</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No tickets yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.subject}</td>
                <td className="px-4 py-3 text-neutral-500">{r.subscriberName || '—'}</td>
                <td className="px-4 py-3 text-xs">{r.category}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (PRI[r.priority]||'')}>{r.priority}</span></td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-900/20">{r.status}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'OPEN' && <button onClick={() => changeStatus(r.id, 'IN_PROGRESS')} className="text-xs text-blue-400 hover:underline">Start</button>}
                  {r.status === 'IN_PROGRESS' && <button onClick={() => changeStatus(r.id, 'RESOLVED')} className="text-xs text-green-400 hover:underline">Resolve</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}