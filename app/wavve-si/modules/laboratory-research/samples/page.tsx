'use client'
import { useEffect, useState } from 'react'
import { TestTube, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SamplesPage() {
  const [rows, setRows] = useState<any[]>([])
  const [projects, setProjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ sampleCode: '', sampleType: 'BIOLOGICAL', projectId: '', description: '', collectedBy: '', location: '', storageLocation: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/research/samples').then(r=>r.json()),
        authedFetch('/api/wavve-si/research/projects').then(r=>r.json()),
      ])
      setRows(a.samples || []); setProjects(b.projects || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.sampleCode.trim() || !f.sampleType) { setError('Code and type required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/research/samples', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ sampleCode: '', sampleType: 'BIOLOGICAL', projectId: '', description: '', collectedBy: '', location: '', storageLocation: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><TestTube className="w-5 h-5 text-teal-500" /> Samples</h2>
          <p className="text-sm text-neutral-500 mt-1">Specimens and their storage</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Register Sample
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Sample Code *" value={f.sampleCode} onChange={e=>setF({...f, sampleCode:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.sampleType} onChange={e=>setF({...f, sampleType:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="BIOLOGICAL">Biological</option><option value="CHEMICAL">Chemical</option><option value="ENVIRONMENTAL">Environmental</option><option value="MATERIAL">Material</option><option value="SOIL">Soil</option><option value="WATER">Water</option>
            </select>
            <select value={f.projectId} onChange={e=>setF({...f, projectId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">- No project -</option>
              {projects.map((p:any) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <input placeholder="Collected By" value={f.collectedBy} onChange={e=>setF({...f, collectedBy:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Collection Location" value={f.location} onChange={e=>setF({...f, location:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Storage Location" value={f.storageLocation} onChange={e=>setF({...f, storageLocation:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Register
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Code</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Storage</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Tests</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-teal-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No samples yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs font-bold">{r.sampleCode}</td>
                <td className="px-4 py-3 text-xs">{r.sampleType}</td>
                <td className="px-4 py-3 text-xs">{r.projectTitle || '-'}</td>
                <td className="px-4 py-3 text-xs">{r.storageLocation || '-'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.status === 'AVAILABLE' ? 'bg-green-900/20 text-green-400' : 'bg-neutral-900/20 text-neutral-400')}>{r.status}</span></td>
                <td className="px-4 py-3 text-right font-mono">{r.testCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}