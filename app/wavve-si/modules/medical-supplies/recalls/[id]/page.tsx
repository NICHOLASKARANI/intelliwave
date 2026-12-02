'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, AlertTriangle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const NEXT_STATUS: Record<string, {next: string; label: string; color: string}[]> = {
  OPEN: [{next: 'INVESTIGATING', label: 'Start Investigation', color: 'bg-blue-600'}, {next: 'RECALLED', label: 'Mark Recalled', color: 'bg-orange-600'}],
  INVESTIGATING: [{next: 'RECALLED', label: 'Mark Recalled', color: 'bg-orange-600'}, {next: 'RESOLVED', label: 'Resolve', color: 'bg-green-600'}],
  RECALLED: [{next: 'RESOLVED', label: 'Resolve', color: 'bg-green-600'}],
  RESOLVED: [{next: 'CLOSED', label: 'Close', color: 'bg-neutral-600'}],
}

export default function RecallDetailPage({ params }: { params: { id: string } }) {
  const [r, setR] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notes, setNotes] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/medical-supplies/recalls/' + params.id); if (!res.ok) throw new Error('Not found'); const j = await res.json(); setR(j.recall); setNotes(j.recall.resolutionNotes || '') } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function update(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/medical-supplies/recalls/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, resolutionNotes: status === 'RESOLVED' || status === 'CLOSED' ? notes : undefined }) }); await load() } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-amber-500" /></div>
  if (error || !r) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/medical-supplies/recalls" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const nexts = NEXT_STATUS[r.status] || []
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/medical-supplies/recalls" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-amber-500" /> {r.productName}</h2><p className="text-sm text-neutral-500 mt-1">{r.recallNumber} · {r.status}</p></div></div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4 space-y-3">
        <Row label="Severity" value={r.severity} />
        <Row label="Batch" value={r.batchNumber || '—'} />
        <Row label="Affected Quantity" value={r.affectedQuantity || '—'} />
        <Row label="Reason" value={r.reason} />
        <Row label="Initiated" value={new Date(r.initiatedAt).toLocaleString('en-GB')} />
        {r.resolvedAt && <Row label="Resolved" value={new Date(r.resolvedAt).toLocaleString('en-GB')} />}
      </div>

      {(r.status === 'INVESTIGATING' || r.status === 'RECALLED') && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 mb-4">
        <p className="text-xs font-bold uppercase text-neutral-500 mb-2">Resolution Notes</p>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" />
      </div>}

      {nexts.length > 0 && <div className="flex gap-3">{nexts.map(n => <button key={n.next} onClick={() => update(n.next)} disabled={saving} className={'px-5 py-2.5 rounded-xl text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 ' + n.color}>{saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : n.label}</button>)}</div>}
    </div>
  )
}

function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}