'use client'
import { useEffect, useState } from 'react'
import { Bug, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SEV: Record<string,string> = { CRITICAL:'bg-red-900/20 text-red-400', HIGH:'bg-amber-900/20 text-amber-400', MEDIUM:'bg-blue-900/20 text-blue-400', LOW:'bg-neutral-900/20 text-neutral-400' }

export default function VulnsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ cveId: '', title: '', description: '', severity: 'MEDIUM', cvssScore: '', category: '', discoveredBy: '', remediationPlan: '' })

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/itsm/vulnerabilities'); const j = await r.json(); setRows(j.vulnerabilities || []) }
    catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.title.trim()) { setError('Title required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/itsm/vulnerabilities', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, cvssScore: f.cvssScore ? Number(f.cvssScore) : null }) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ cveId: '', title: '', description: '', severity: 'MEDIUM', cvssScore: '', category: '', discoveredBy: '', remediationPlan: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function resolve(id: string) {
    try { await authedFetch('/api/wavve-si/itsm/vulnerabilities', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'REMEDIATED' }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Bug className="w-5 h-5 text-purple-500" /> Vulnerabilities</h2>
          <p className="text-sm text-neutral-500 mt-1">CVE register and remediation tracking</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Log Vulnerability
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="CVE ID (e.g. CVE-2024-12345)" value={f.cveId} onChange={e=>setF({...f, cveId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
            <input placeholder="Title *" value={f.title} onChange={e=>setF({...f, title:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.severity} onChange={e=>setF({...f, severity:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option>
            </select>
            <input type="number" step="0.1" placeholder="CVSS Score" value={f.cvssScore} onChange={e=>setF({...f, cvssScore:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Discovered By" value={f.discoveredBy} onChange={e=>setF({...f, discoveredBy:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <textarea placeholder="Description" value={f.description} onChange={e=>setF({...f, description:e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Log
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">CVE</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Severity</th><th className="px-4 py-3 text-right">CVSS</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Affected</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-purple-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No vulnerabilities tracked</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs">{r.cveId || '-'}</td>
                <td className="px-4 py-3 font-bold">{r.title}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (SEV[r.severity]||'')}>{r.severity}</span></td>
                <td className="px-4 py-3 text-right font-mono">{r.cvssScore ? r.cvssScore.toFixed(1) : '-'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.status === 'REMEDIATED' ? 'bg-green-900/20 text-green-400' : 'bg-amber-900/20 text-amber-400')}>{r.status}</span></td>
                <td className="px-4 py-3 text-right font-mono">{r.affectedAssets}</td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'OPEN' && <button onClick={() => resolve(r.id)} className="text-xs text-green-400 hover:underline">Remediate</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}