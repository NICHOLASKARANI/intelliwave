'use client'
import { useEffect, useState } from 'react'
import { CheckCircle2, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function QualityTestsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ itemId: '', testCode: '', testName: '', testType: 'INSPECTION', sampleSize: '', passedQty: '', failedQty: '' })

  async function load() {
    setLoading(true); setError('')
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/plm/quality-tests').then(r=>r.json()),
        authedFetch('/api/wavve-si/plm/items').then(r=>r.json()),
      ])
      setRows(a.qualityTests || []); setItems(b.items || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!form.itemId || !form.testCode.trim() || !form.testName.trim()) { setError('Item, code, name required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/plm/quality-tests', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, sampleSize: form.sampleSize ? Number(form.sampleSize) : null, passedQty: Number(form.passedQty) || 0, failedQty: Number(form.failedQty) || 0 }) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setForm({ itemId: '', testCode: '', testName: '', testType: 'INSPECTION', sampleSize: '', passedQty: '', failedQty: '' })
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function mark(id: string, result: string) {
    try { await authedFetch('/api/wavve-si/plm/quality-tests', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, result }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-blue-500" /> Quality Tests</h2>
          <p className="text-sm text-neutral-500 mt-1">Quality inspections and results</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Test
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <h3 className="text-sm font-bold">New Quality Test</h3>
          <select value={form.itemId} onChange={e=>setForm({...form, itemId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Item -</option>
            {items.map((i:any) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Test code *" value={form.testCode} onChange={e=>setForm({...form, testCode:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Test name *" value={form.testName} onChange={e=>setForm({...form, testName:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Sample size" value={form.sampleSize} onChange={e=>setForm({...form, sampleSize:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Passed" value={form.passedQty} onChange={e=>setForm({...form, passedQty:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Failed" value={form.failedQty} onChange={e=>setForm({...form, failedQty:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Item</th><th className="px-4 py-3">Test</th><th className="px-4 py-3">Sample</th><th className="px-4 py-3">Result</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No quality tests yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.itemName}</td>
                <td className="px-4 py-3">{r.testName} <span className="text-xs text-neutral-500">({r.testCode})</span></td>
                <td className="px-4 py-3 text-xs">{r.sampleSize || '-'} (P:{r.passedQty} F:{r.failedQty})</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.result === 'PASSED' ? 'bg-green-900/20 text-green-400' : r.result === 'FAILED' ? 'bg-red-900/20 text-red-400' : 'bg-amber-900/20 text-amber-400')}>{r.result}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.result === 'PENDING' && <>
                    <button onClick={() => mark(r.id, 'PASSED')} className="text-xs text-green-400 hover:underline mr-2">Pass</button>
                    <button onClick={() => mark(r.id, 'FAILED')} className="text-xs text-red-400 hover:underline">Fail</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}