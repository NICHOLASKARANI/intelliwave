'use client'
import { useEffect, useState } from 'react'
import { AlertTriangle, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SEV: Record<string,string> = { CRITICAL:'bg-red-900/20 text-red-400', HIGH:'bg-amber-900/20 text-amber-400', MEDIUM:'bg-blue-900/20 text-blue-400', LOW:'bg-neutral-900/20 text-neutral-400' }

export default function IncidentsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [assets, setAssets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ title: '', description: '', assetId: '', category: 'OTHER', severity: 'MEDIUM', priority: 'MEDIUM', reportedBy: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/itsm/incidents').then(r=>r.json()),
        authedFetch('/api/wavve-si/itsm/assets').then(r=>r.json()),
      ])
      setRows(a.incidents || []); setAssets(b.assets || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.title.trim()) { setError('Title required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/itsm/incidents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ title: '', description: '', assetId: '', category: 'OTHER', severity: 'MEDIUM', priority: 'MEDIUM', reportedBy: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function advance(id: string, status: string) {
    try { await authedFetch('/api/wavve-si/itsm/incidents', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-500" /> Security Incidents</h2>
          <p className="text-sm text-neutral-500 mt-1">Security and IT incidents</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Report Incident
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <input placeholder="Title *" value={f.title} onChange={e=>setF({...f, title:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <textarea placeholder="Description" value={f.description} onChange={e=>setF({...f, description:e.target.value})} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={f.assetId} onChange={e=>setF({...f, assetId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">- No asset -</option>
              {assets.map((a:any) => <option key={a.id} value={a.id}>{a.assetTag} - {a.name}</option>)}
            </select>
            <select value={f.severity} onChange={e=>setF({...f, severity:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option>
            </select>
            <select value={f.category} onChange={e=>setF({...f, category:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="MALWARE">Malware</option><option value="PHISHING">Phishing</option><option value="UNAUTHORIZED_ACCESS">Unauthorized Access</option><option value="DATA_BREACH">Data Breach</option><option value="DDOS">DDoS</option><option value="OUTAGE">Outage</option><option value="OTHER">Other</option>
            </select>
            <input placeholder="Reported By" value={f.reportedBy} onChange={e=>setF({...f, reportedBy:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Report
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Incident #</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Asset</th><th className="px-4 py-3">Severity</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-red-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No incidents yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs text-red-400">{r.incidentNumber}</td>
                <td className="px-4 py-3 font-bold">{r.title}</td>
                <td className="px-4 py-3 text-xs">{r.assetTag || '-'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs font-bold ' + (SEV[r.severity]||'')}>{r.severity}</span></td>
                <td className="px-4 py-3"><span className="px-2 py-1 rounded text-xs bg-neutral-900/20">{r.status}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'OPEN' && <button onClick={() => advance(r.id, 'ACKNOWLEDGED')} className="text-xs text-blue-400 hover:underline">Ack</button>}
                  {r.status === 'ACKNOWLEDGED' && <button onClick={() => advance(r.id, 'IN_PROGRESS')} className="text-xs text-amber-400 hover:underline">Start</button>}
                  {r.status === 'IN_PROGRESS' && <button onClick={() => advance(r.id, 'RESOLVED')} className="text-xs text-green-400 hover:underline">Resolve</button>}
                  {r.status === 'RESOLVED' && <button onClick={() => advance(r.id, 'CLOSED')} className="text-xs text-neutral-400 hover:underline">Close</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}