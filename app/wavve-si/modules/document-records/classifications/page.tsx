'use client'
import { useEffect, useState } from 'react'
import { Tag, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function ClassificationsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [policies, setPolicies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ name: '', sensitivity: 'INTERNAL', description: '', retentionPolicyId: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/docrec/classifications').then(r=>r.json()),
        authedFetch('/api/wavve-si/docrec/retention-policies').then(r=>r.json()),
      ])
      setRows(a.classifications || []); setPolicies(b.policies || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.name.trim()) { setError('Name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/docrec/classifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ name: '', sensitivity: 'INTERNAL', description: '', retentionPolicyId: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  const SENS_COLOR: Record<string,string> = { PUBLIC:'bg-green-900/20 text-green-400', INTERNAL:'bg-blue-900/20 text-blue-400', CONFIDENTIAL:'bg-amber-900/20 text-amber-400', SECRET:'bg-red-900/20 text-red-400', TOP_SECRET:'bg-purple-900/20 text-purple-400' }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Tag className="w-5 h-5 text-slate-400" /> Classifications</h2>
          <p className="text-sm text-neutral-500 mt-1">Sensitivity categories with retention link</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Classification
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <input placeholder="Name * (e.g. Financial Records)" value={f.name} onChange={e=>setF({...f, name:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={f.sensitivity} onChange={e=>setF({...f, sensitivity:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="PUBLIC">Public</option><option value="INTERNAL">Internal</option><option value="CONFIDENTIAL">Confidential</option><option value="SECRET">Secret</option><option value="TOP_SECRET">Top Secret</option>
            </select>
            <select value={f.retentionPolicyId} onChange={e=>setF({...f, retentionPolicyId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">- No default policy -</option>
              {policies.map((p:any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <textarea placeholder="Description" value={f.description} onChange={e=>setF({...f, description:e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Name</th><th className="px-4 py-3">Sensitivity</th><th className="px-4 py-3">Default Policy</th><th className="px-4 py-3">Status</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-neutral-500">No classifications yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (SENS_COLOR[r.sensitivity]||'')}>{r.sensitivity}</span></td>
                <td className="px-4 py-3 text-xs">{r.policyName || '-'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.isActive ? 'bg-green-900/20 text-green-400' : 'bg-neutral-900/20 text-neutral-400')}>{r.isActive ? 'ACTIVE' : 'INACTIVE'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}