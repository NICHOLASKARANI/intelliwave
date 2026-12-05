'use client'
import { useEffect, useState } from 'react'
import { Leaf, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const HC: Record<string, string> = { HEALTHY: 'bg-green-900/20 text-green-400', SICK: 'bg-red-900/20 text-red-400', TREATMENT: 'bg-amber-900/20 text-amber-400', QUARANTINE: 'bg-purple-900/20 text-purple-400' }
export default function LivestockPage() {
  const [rows, setRows] = useState<any[]>([])
  const [farms, setFarms] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ farmId: '', tag: '', species: 'CATTLE', breed: '', count: 1, sex: 'MIXED', healthStatus: 'HEALTHY' })
  const [posting, setPosting] = useState(false)
  async function load() {
    setLoading(true)
    try { const [a, b] = await Promise.all([authedFetch('/api/wavve-si/agri/livestock').then(r => r.json()), authedFetch('/api/wavve-si/agri/farms').then(r => r.json())]); setRows(a.livestock || []); setFarms(b.farms || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function create() {
    if (!form.farmId || !form.tag.trim()) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/agri/livestock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ farmId: form.farmId, tag: form.tag.trim(), species: form.species, breed: form.breed.trim() || null, count: form.count, sex: form.sex, healthStatus: form.healthStatus }) })
      if (r.ok) { setShowForm(false); setForm({ farmId: '', tag: '', species: 'CATTLE', breed: '', count: 1, sex: 'MIXED', healthStatus: 'HEALTHY' }); await load() }
    } finally { setPosting(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Leaf className="w-5 h-5 text-lime-500" /> Livestock</h2><p className="text-sm text-neutral-500 mt-1">Livestock registry</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-lime-800/40 bg-lime-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
            <select value={form.farmId} onChange={e => setForm({...form, farmId: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Farm —</option>{farms.map(f => <option key={f.id} value={f.id}>{f.code} · {f.name}</option>)}</select>
            <input placeholder="Tag" value={form.tag} onChange={e => setForm({...form, tag: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={form.species} onChange={e => setForm({...form, species: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['CATTLE','GOAT','SHEEP','POULTRY','PIG','RABBIT','OTHER'].map(s => <option key={s}>{s}</option>)}</select>
            <input placeholder="Breed" value={form.breed} onChange={e => setForm({...form, breed: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Count" value={form.count} onChange={e => setForm({...form, count: parseInt(e.target.value)||1})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={form.healthStatus} onChange={e => setForm({...form, healthStatus: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['HEALTHY','SICK','TREATMENT','QUARANTINE'].map(h => <option key={h}>{h}</option>)}</select>
          </div>
          <button onClick={create} disabled={posting || !form.farmId || !form.tag} className="px-4 py-2 rounded-lg bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Creating…' : 'Create Batch'}</button>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Tag</th><th className="px-4 py-3">Farm</th><th className="px-4 py-3">Species</th><th className="px-4 py-3">Breed</th><th className="px-4 py-3">Count</th><th className="px-4 py-3">Health</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No livestock</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-mono text-xs text-lime-400">{r.tag}</td><td className="px-4 py-3 text-xs">{r.farmName}</td><td className="px-4 py-3 font-bold">{r.species}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.breed || '—'}</td><td className="px-4 py-3 font-mono">{r.count}</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (HC[r.healthStatus] || '')}>{r.healthStatus}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}