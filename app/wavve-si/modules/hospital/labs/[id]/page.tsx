'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus, FlaskConical, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const FLOW: Record<string, {next: string; label: string; color: string}[]> = {
  PENDING: [{next: 'SAMPLE_COLLECTED', label: 'Sample Collected', color: 'bg-blue-600 hover:bg-blue-700'}, {next: 'CANCELLED', label: 'Cancel', color: 'bg-red-600 hover:bg-red-700'}],
  SAMPLE_COLLECTED: [{next: 'IN_PROGRESS', label: 'Start Analysis', color: 'bg-indigo-600 hover:bg-indigo-700'}],
  IN_PROGRESS: [{next: 'COMPLETED', label: 'Complete', color: 'bg-green-600 hover:bg-green-700'}],
}

export default function LabDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [newResult, setNewResult] = useState({ parameterName: '', value: '', unit: '', referenceRange: '', flag: '' })

  async function load() {
    setLoading(true)
    try {
      const res = await authedFetch('/api/wavve-si/hospital/labs/' + params.id)
      if (!res.ok) throw new Error('Not found')
      setData(await res.json())
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus(s: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/hospital/labs/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: s }) }); await load() } catch {} finally { setSaving(false) }
  }

  async function addResult() {
    if (!newResult.parameterName || !newResult.value) return
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/hospital/labs/' + params.id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newResult) })
      if (res.ok) { setNewResult({ parameterName: '', value: '', unit: '', referenceRange: '', flag: '' }); await load() }
    } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-amber-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/hospital/labs" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const l = data.labOrder
  const flow = FLOW[l.status] || []
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/hospital/labs" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{l.testName}</h2><p className="text-sm text-neutral-500 mt-1">{l.orderNumber} · {l.patientName} · {l.status}</p></div></div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <Info label="Patient" value={`${l.patientName} (${l.patientNumber})`} />
        <Info label="Doctor" value={l.doctorName || '—'} />
        <Info label="Priority" value={l.priority} />
      </div>

      {flow.length > 0 && <div className="flex gap-3 mb-6">{flow.map(f => <button key={f.next} onClick={() => changeStatus(f.next)} disabled={saving} className={'px-5 py-2.5 rounded-xl text-white font-bold text-sm ' + f.color + ' disabled:opacity-50'}>{saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : f.label}</button>)}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><FlaskConical className="w-4 h-4 text-amber-500" /> Results ({data.results.length})</h3>
        {data.results.length === 0 ? <p className="text-xs text-neutral-500">No results yet</p> : (
          <table className="w-full text-sm mb-4">
            <thead className="text-xs uppercase text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
              <tr><th className="text-left py-2">Parameter</th><th className="text-left py-2">Value</th><th className="text-left py-2">Unit</th><th className="text-left py-2">Reference</th></tr>
            </thead>
            <tbody>{data.results.map((r: any) => <tr key={r.id} className="border-b border-neutral-100 dark:border-neutral-800/50"><td className="py-2">{r.parameterName}</td><td className="py-2 font-mono">{r.value}</td><td className="py-2 text-neutral-500">{r.unit || '—'}</td><td className="py-2 text-neutral-500">{r.referenceRange || '—'}</td></tr>)}</tbody>
          </table>
        )}
        <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
          <p className="text-xs font-bold uppercase text-neutral-500 mb-2">Add Result</p>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
            <input placeholder="Parameter *" value={newResult.parameterName} onChange={e => setNewResult({...newResult, parameterName: e.target.value})} className="md:col-span-2 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Value *" value={newResult.value} onChange={e => setNewResult({...newResult, value: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Unit" value={newResult.unit} onChange={e => setNewResult({...newResult, unit: e.target.value})} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <button onClick={addResult} disabled={saving || !newResult.parameterName || !newResult.value} className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Info({ label, value }: any) {
  return <div className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-bold">{value}</p></div>
}