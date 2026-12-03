'use client'
import { useEffect, useState } from 'react'
import { Server, Plus, Loader2, RefreshCw, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AssetsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ assetTag: '', name: '', assetType: 'SERVER', manufacturer: '', model: '', serialNumber: '', ipAddress: '', hostname: '', location: '', owner: '', environment: 'PRODUCTION', criticality: 'MEDIUM' })

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/itsm/assets' + (q ? '?q=' + encodeURIComponent(q) : '')); const j = await r.json(); setRows(j.assets || []) }
    catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [q])

  async function create() {
    setError('')
    if (!f.assetTag.trim() || !f.name.trim()) { setError('Asset tag and name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/itsm/assets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ assetTag: '', name: '', assetType: 'SERVER', manufacturer: '', model: '', serialNumber: '', ipAddress: '', hostname: '', location: '', owner: '', environment: 'PRODUCTION', criticality: 'MEDIUM' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Server className="w-5 h-5 text-sky-500" /> IT Assets</h2>
          <p className="text-sm text-neutral-500 mt-1">Servers, workstations, network gear</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Register Asset
        </button>
      </div>
      <div className="mb-4 relative">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-500" />
        <input placeholder="Search by tag, name, hostname..." value={q} onChange={e => setQ(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Asset Tag *" value={f.assetTag} onChange={e=>setF({...f, assetTag:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
            <input placeholder="Name *" value={f.name} onChange={e=>setF({...f, name:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.assetType} onChange={e=>setF({...f, assetType:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="SERVER">Server</option><option value="WORKSTATION">Workstation</option><option value="NETWORK">Network Gear</option><option value="MOBILE">Mobile</option><option value="CLOUD">Cloud</option><option value="OTHER">Other</option>
            </select>
            <select value={f.criticality} onChange={e=>setF({...f, criticality:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option>
            </select>
            <input placeholder="Manufacturer" value={f.manufacturer} onChange={e=>setF({...f, manufacturer:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Model" value={f.model} onChange={e=>setF({...f, model:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="IP Address" value={f.ipAddress} onChange={e=>setF({...f, ipAddress:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
            <input placeholder="Hostname" value={f.hostname} onChange={e=>setF({...f, hostname:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Register
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Tag</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Hostname</th><th className="px-4 py-3">Criticality</th><th className="px-4 py-3 text-right">Incidents</th><th className="px-4 py-3 text-right">Vulns</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-sky-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No assets yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs font-bold">{r.assetTag}</td>
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-xs">{r.assetType}</td>
                <td className="px-4 py-3 text-xs">{r.hostname || '-'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.criticality === 'CRITICAL' ? 'bg-red-900/20 text-red-400' : r.criticality === 'HIGH' ? 'bg-amber-900/20 text-amber-400' : 'bg-neutral-900/20 text-neutral-400')}>{r.criticality}</span></td>
                <td className="px-4 py-3 text-right font-mono">{r.openIncidents}</td>
                <td className="px-4 py-3 text-right font-mono">{r.openVulns}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}