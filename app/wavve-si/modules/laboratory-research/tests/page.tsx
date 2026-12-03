'use client'
import { useEffect, useState } from 'react'
import { FlaskConical, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function TestsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [samples, setSamples] = useState<any[]>([])
  const [equipment, setEquipment] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ sampleId: '', testCode: '', testName: '', testType: 'ANALYTICAL', equipmentId: '', performedBy: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b, c] = await Promise.all([
        authedFetch('/api/wavve-si/research/tests').then(r=>r.json()),
        authedFetch('/api/wavve-si/research/samples').then(r=>r.json()),
        authedFetch('/api/wavve-si/research/equipment').then(r=>r.json()),
      ])
      setRows(a.tests || []); setSamples(b.samples || []); setEquipment(c.equipment || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.sampleId || !f.testCode.trim() || !f.testName.trim()) { setError('Sample, code, name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/research/tests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ sampleId: '', testCode: '', testName: '', testType: 'ANALYTICAL', equipmentId: '', performedBy: '' }); await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function markStatus(id: string, status: string) {
    try { await authedFetch('/api/wavve-si/research/tests', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><FlaskConical className="w-5 h-5 text-teal-500" /> Tests</h2>
          <p className="text-sm text-neutral-500 mt-1">Experiments and analysis</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Test
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={f.sampleId} onChange={e=>setF({...f, sampleId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm md:col-span-2">
              <option value="">- Select Sample -</option>
              {samples.map((s:any) => <option key={s.id} value={s.id}>{s.sampleCode} ({s.sampleType})</option>)}
            </select>
            <input placeholder="Test Code *" value={f.testCode} onChange={e=>setF({...f, testCode:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Test Name *" value={f.testName} onChange={e=>setF({...f, testName:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.testType} onChange={e=>setF({...f, testType:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="ANALYTICAL">Analytical</option><option value="CHEMICAL">Chemical</option><option value="BIOLOGICAL">Biological</option><option value="PHYSICAL">Physical</option><option value="MICROBIOLOGICAL">Microbiological</option>
            </select>
            <select value={f.equipmentId} onChange={e=>setF({...f, equipmentId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">- No equipment -</option>
              {equipment.map((e:any) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <input placeholder="Performed By" value={f.performedBy} onChange={e=>setF({...f, performedBy:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm md:col-span-2" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Code</th><th className="px-4 py-3">Test Name</th><th className="px-4 py-3">Sample</th><th className="px-4 py-3">Equipment</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Results</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-teal-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No tests yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-mono text-xs">{r.testCode}</td>
                <td className="px-4 py-3 font-bold">{r.testName}</td>
                <td className="px-4 py-3 text-xs">{r.sampleCode}</td>
                <td className="px-4 py-3 text-xs">{r.equipmentName || '-'}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.status === 'COMPLETED' ? 'bg-green-900/20 text-green-400' : r.status === 'IN_PROGRESS' ? 'bg-blue-900/20 text-blue-400' : 'bg-amber-900/20 text-amber-400')}>{r.status}</span></td>
                <td className="px-4 py-3 text-right font-mono">{r.resultCount}</td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'PENDING' && <button onClick={() => markStatus(r.id, 'IN_PROGRESS')} className="text-xs text-blue-400 hover:underline">Start</button>}
                  {r.status === 'IN_PROGRESS' && <button onClick={() => markStatus(r.id, 'COMPLETED')} className="text-xs text-green-400 hover:underline">Complete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}