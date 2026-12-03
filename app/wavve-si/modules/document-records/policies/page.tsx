'use client'
import { useEffect, useState } from 'react'
import { ShieldCheck, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function PoliciesPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ code: '', name: '', description: '', retentionMonths: 12, dispositionAction: 'ARCHIVE', legalHold: false })

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/docrec/retention-policies'); const j = await r.json(); setRows(j.policies || []) }
    catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.code.trim() || !f.name.trim()) { setError('Code and name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/docrec/retention-policies', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, retentionMonths: Number(f.retentionMonths) }) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ code: '', name: '', description: '', retentionMonths: 12, dispositionAction: 'ARCHIVE', legalHold: false }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-slate-400" /> Retention Policies</h2>
          <p className="text-sm text-neutral-500 mt-1">Define how long records must be kept</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Policy
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Code *" value={f.code} onChange={e=>setF({...f, code:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
            <input placeholder="Name *" value={f.name} onChange={e=>setF({...f, name:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Retention (months) *" value={f.retentionMonths} onChange={e=>setF({...f, retentionMonths: Number(e.target.value) || 0})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.dispositionAction} onChange={e=>setF({...f, dispositionAction:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="ARCHIVE">Archive</option><option value="DESTROY">Destroy</option><option value="REVIEW">Review</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.legalHold} onChange={e=>setF({...f, legalHold:e.target.checked})} /> Apply default legal hold</label>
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
            <th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3 text-right">Months</th><th className="px-4 py-3">Disposition</th><th className="px-4 py-3">Legal Hold</th><th className="px-4 py-3 text-right">Assignments</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No policies yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs font-bold">{r.code}</td>
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-right font-mono">{r.retentionMonths}</td>
                <td className="px-4 py-3 text-xs">{r.dispositionAction}</td>
                <td className="px-4 py-3 text-xs">{r.legalHold ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3 text-right font-mono">{r.activeAssignments}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}