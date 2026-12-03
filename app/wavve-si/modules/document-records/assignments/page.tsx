'use client'
import { useEffect, useState } from 'react'
import { FileText, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AssignmentsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [docs, setDocs] = useState<any[]>([])
  const [policies, setPolicies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ documentId: '', policyId: '', notes: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b, c] = await Promise.all([
        authedFetch('/api/wavve-si/docrec/retention-assignments').then(r=>r.json()),
        authedFetch('/api/wavve-si/docrec/documents').then(r=>r.json()),
        authedFetch('/api/wavve-si/docrec/retention-policies').then(r=>r.json()),
      ])
      setRows(a.assignments || []); setDocs(b.documents || []); setPolicies(c.policies || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.documentId || !f.policyId) { setError('Document and policy required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/docrec/retention-assignments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ documentId: '', policyId: '', notes: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function toggleHold(id: string, current: boolean) {
    try { await authedFetch('/api/wavve-si/docrec/retention-assignments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, legalHold: !current }) }); await load() }
    catch {}
  }
  async function dispose(id: string) {
    try { await authedFetch('/api/wavve-si/docrec/retention-assignments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'DISPOSED' }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><FileText className="w-5 h-5 text-slate-400" /> Retention Assignments</h2>
          <p className="text-sm text-neutral-500 mt-1">Link documents to policies</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Assign
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          {docs.length === 0 && <div className="p-3 rounded-xl bg-amber-900/20 border border-amber-800/40 text-amber-400 text-sm">No documents in the system yet. Upload documents via the Document Management module first.</div>}
          <select value={f.documentId} onChange={e=>setF({...f, documentId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Document -</option>
            {docs.map((d:any) => <option key={d.id} value={d.id}>{d.originalName || d.fileName}</option>)}
          </select>
          <select value={f.policyId} onChange={e=>setF({...f, policyId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Policy -</option>
            {policies.map((p:any) => <option key={p.id} value={p.id}>{p.name} ({p.retentionMonths} months)</option>)}
          </select>
          <textarea placeholder="Notes" value={f.notes} onChange={e=>setF({...f, notes:e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Assign
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Document</th><th className="px-4 py-3">Policy</th><th className="px-4 py-3">Retain Until</th><th className="px-4 py-3">Legal Hold</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No assignments yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.documentName || r.fileName}</td>
                <td className="px-4 py-3 text-xs">{r.policyName}</td>
                <td className="px-4 py-3 text-xs">{r.retainUntil ? new Date(r.retainUntil).toLocaleDateString('en-GB') : '-'}</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleHold(r.id, r.legalHold)} className={'text-xs px-2 py-1 rounded ' + (r.legalHold ? 'bg-red-900/20 text-red-400' : 'bg-neutral-900/20 text-neutral-400')}>
                    {r.legalHold ? 'HOLD' : 'None'}
                  </button>
                </td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.status === 'DISPOSED' ? 'bg-neutral-900/20 text-neutral-400' : 'bg-green-900/20 text-green-400')}>{r.status}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'ACTIVE' && !r.legalHold && <button onClick={() => dispose(r.id)} className="text-xs text-amber-400 hover:underline">Dispose</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}