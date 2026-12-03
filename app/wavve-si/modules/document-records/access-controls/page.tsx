'use client'
import { useEffect, useState } from 'react'
import { Lock, Plus, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AccessControlsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [docs, setDocs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ documentId: '', subjectType: 'USER', subjectId: '', subjectName: '', permission: 'VIEW', notes: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/docrec/access-controls').then(r=>r.json()),
        authedFetch('/api/wavve-si/docrec/documents').then(r=>r.json()),
      ])
      setRows(a.controls || []); setDocs(b.documents || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.documentId || !f.subjectId.trim()) { setError('Document and subject ID required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/docrec/access-controls', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ documentId: '', subjectType: 'USER', subjectId: '', subjectName: '', permission: 'VIEW', notes: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function remove(id: string) {
    if (!confirm('Remove this access control?')) return
    try { await authedFetch('/api/wavve-si/docrec/access-controls?id=' + id, { method: 'DELETE' }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Lock className="w-5 h-5 text-slate-400" /> Access Control</h2>
          <p className="text-sm text-neutral-500 mt-1">Per-document permissions</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Grant Access
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          {docs.length === 0 && <div className="p-3 rounded-xl bg-amber-900/20 border border-amber-800/40 text-amber-400 text-sm">No documents uploaded yet.</div>}
          <select value={f.documentId} onChange={e=>setF({...f, documentId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Document -</option>
            {docs.map((d:any) => <option key={d.id} value={d.id}>{d.originalName || d.fileName}</option>)}
          </select>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={f.subjectType} onChange={e=>setF({...f, subjectType:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="USER">User</option><option value="ROLE">Role</option><option value="GROUP">Group</option><option value="PUBLIC">Public</option>
            </select>
            <select value={f.permission} onChange={e=>setF({...f, permission:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="VIEW">View</option><option value="COMMENT">Comment</option><option value="EDIT">Edit</option><option value="SHARE">Share</option><option value="DELETE">Delete</option><option value="ADMIN">Admin</option>
            </select>
            <input placeholder="Subject ID *" value={f.subjectId} onChange={e=>setF({...f, subjectId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
            <input placeholder="Subject Name" value={f.subjectName} onChange={e=>setF({...f, subjectName:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Grant
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Document</th><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Permission</th><th className="px-4 py-3">Expires</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No ACL entries yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.documentName || r.fileName}</td>
                <td className="px-4 py-3 text-xs">{r.subjectName || r.subjectId}</td>
                <td className="px-4 py-3 text-xs">{r.subjectType}</td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-slate-900/20 text-slate-300">{r.permission}</span></td>
                <td className="px-4 py-3 text-xs">{r.expiresAt ? new Date(r.expiresAt).toLocaleDateString('en-GB') : 'Never'}</td>
                <td className="px-4 py-3 text-right"><button onClick={() => remove(r.id)} className="text-xs text-red-400 hover:underline"><Trash2 className="w-3 h-3 inline" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}