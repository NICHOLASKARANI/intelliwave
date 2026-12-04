'use client'
import { useEffect, useState } from 'react'
import { DollarSign, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function FeesPage() {
  const [fees, setFees] = useState<any[]>([])
  const [classes, setClasses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [f, setF] = useState({ feeName: '', classId: '', term: '', year: new Date().getFullYear(), amount: '', dueDate: '', description: '' })

  async function load() {
    setLoading(true)
    try {
      const [fRes, cRes] = await Promise.all([
        authedFetch('/api/wavve-si/school/fees').then(r => r.json()),
        authedFetch('/api/wavve-si/school/classes').then(r => r.json()),
      ])
      setFees(fRes.fees || []); setClasses(cRes.classes || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  async function createFee() {
    if (!f.feeName || !f.amount) return
    setSaving(true)
    try { await authedFetch('/api/wavve-si/school/fees', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, amount: parseFloat(f.amount) }) }); setF({ feeName: '', classId: '', term: '', year: new Date().getFullYear(), amount: '', dueDate: '', description: '' }); setShowForm(false); await load() } catch {} finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><DollarSign className="w-5 h-5 text-emerald-500" /> Fee Structure</h2><p className="text-sm text-neutral-500 mt-1">School fee definitions</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Fee</button>
      </div>

      {showForm && <div className="mb-4 p-4 rounded-xl border border-emerald-800/40 bg-emerald-900/10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
          <input placeholder="Fee name *" value={f.feeName} onChange={e => setF({...f, feeName: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <select value={f.classId} onChange={e => setF({...f, classId: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm"><option value="">All classes</option>{classes.map((c: any) => <option key={c.id} value={c.id}>{c.className}</option>)}</select>
          <input placeholder="Amount *" type="number" value={f.amount} onChange={e => setF({...f, amount: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Term" value={f.term} onChange={e => setF({...f, term: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input type="date" value={f.dueDate} onChange={e => setF({...f, dueDate: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Description" value={f.description} onChange={e => setF({...f, description: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <button onClick={createFee} disabled={saving} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-bold disabled:opacity-50">Create Fee</button>
        </div>
      </div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Fee Name</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Term</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Due</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></td></tr>}
            {!loading && fees.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No fee structures yet</td></tr>}
            {!loading && fees.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.feeName}</td>
                <td className="px-4 py-3 text-neutral-500">{r.className || 'All'}</td>
                <td className="px-4 py-3 text-neutral-500">{r.term || '—'}</td>
                <td className="px-4 py-3 font-mono text-emerald-400">{r.currency} {Number(r.amount).toLocaleString()}</td>
                <td className="px-4 py-3 text-xs text-neutral-500">{r.dueDate ? new Date(r.dueDate).toLocaleDateString('en-GB') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}