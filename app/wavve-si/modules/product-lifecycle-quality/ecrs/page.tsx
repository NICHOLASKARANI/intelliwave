'use client'
import { useEffect, useState } from 'react'
import { AlertCircle, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const PRI: Record<string, string> = { URGENT:'bg-red-900/20 text-red-400', HIGH:'bg-amber-900/20 text-amber-400', NORMAL:'bg-blue-900/20 text-blue-400', LOW:'bg-neutral-900/20 text-neutral-400' }

export default function EcrsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ itemId: '', title: '', description: '', reason: '', priority: 'NORMAL' })

  async function load() {
    setLoading(true); setError('')
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/plm/ecrs').then(r=>r.json()),
        authedFetch('/api/wavve-si/plm/items').then(r=>r.json()),
      ])
      setRows(a.ecrs || []); setItems(b.items || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!form.itemId || !form.title.trim()) { setError('Item and title required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/plm/ecrs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setForm({ itemId: '', title: '', description: '', reason: '', priority: 'NORMAL' })
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function advance(id: string, status: string) {
    try { await authedFetch('/api/wavve-si/plm/ecrs', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><AlertCircle className="w-5 h-5 text-amber-500" /> Engineering Change Requests</h2>
          <p className="text-sm text-neutral-500 mt-1">Track proposed changes and approvals</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New ECR
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <h3 className="text-sm font-bold">New ECR</h3>
          <select value={form.itemId} onChange={e=>setForm({...form, itemId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Item -</option>
            {items.map((i:any) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <input placeholder="Title *" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <textarea placeholder="Description" value={form.description} onChange={e=>setForm({...form, description:e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          <textarea placeholder="Reason for change" value={form.reason} onChange={e=>setForm({...form, reason:e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          <select value={form.priority} onChange={e=>setForm({...form, priority:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="LOW">Low</option><option value="NORMAL">Normal</option><option value="HIGH">High</option><option value="URGENT">Urgent</option>
          </select>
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
            <th className="px-4 py-3">ECR #</th><th className="px-4 py-3">Item</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No ECRs yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs text-amber-400">{r.ecrNumber}</td>
                <td className="px-4 py-3 font-bold">{r.itemName}</td>
                <td className="px-4 py-3">{r.title}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (PRI[r.priority]||'')}>{r.priority}</span></td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-900/20">{r.status}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'DRAFT' && <button onClick={() => advance(r.id, 'SUBMITTED')} className="text-xs text-blue-400 hover:underline">Submit</button>}
                  {r.status === 'SUBMITTED' && <button onClick={() => advance(r.id, 'APPROVED')} className="text-xs text-green-400 hover:underline">Approve</button>}
                  {r.status === 'APPROVED' && <button onClick={() => advance(r.id, 'IMPLEMENTED')} className="text-xs text-violet-400 hover:underline">Implement</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}