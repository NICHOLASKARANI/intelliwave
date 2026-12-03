'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Bell, CheckCircle2, XCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const FLOW: Record<string, {next: string; label: string; color: string}[]> = {
  PENDING: [{next: 'NOTIFIED', label: 'Notify Member', color: 'bg-blue-600 hover:bg-blue-700'}, {next: 'CANCELLED', label: 'Cancel', color: 'bg-red-600 hover:bg-red-700'}],
  NOTIFIED: [{next: 'FULFILLED', label: 'Mark Fulfilled', color: 'bg-green-600 hover:bg-green-700'}, {next: 'CANCELLED', label: 'Cancel', color: 'bg-red-600 hover:bg-red-700'}],
}

export default function ReservationDetailPage({ params }: { params: { id: string } }) {
  const [r, setR] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/library/reservations/' + params.id); if (!res.ok) throw new Error('Not found'); const j = await res.json(); setR(j.reservation) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function update(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/library/reservations/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-amber-500" /></div>
  if (error || !r) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/library/reservations" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const flow = FLOW[r.status] || []
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/library/reservations" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{r.bookTitle}</h2><p className="text-sm text-neutral-500 mt-1">{r.memberName} · {r.status}</p></div></div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4 space-y-3">
        <Row label="Book" value={`${r.bookTitle} (${r.bookAuthor || '—'})`} />
        <Row label="Member" value={`${r.memberName} ${r.memberPhone ? '· ' + r.memberPhone : ''}`} />
        <Row label="Reserved" value={new Date(r.reservedAt).toLocaleString('en-GB')} />
        {r.notifiedAt && <Row label="Notified" value={new Date(r.notifiedAt).toLocaleString('en-GB')} />}
        {r.fulfilledAt && <Row label="Fulfilled" value={new Date(r.fulfilledAt).toLocaleString('en-GB')} />}
      </div>

      {flow.length > 0 && <div className="flex gap-3">{flow.map(f => <button key={f.next} onClick={() => update(f.next)} disabled={saving} className={'px-5 py-2.5 rounded-xl text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50 ' + f.color}>{saving ? <Loader2 className="w-4 h-4 animate-spin inline" /> : f.next === 'NOTIFIED' ? <Bell className="w-4 h-4" /> : f.next === 'FULFILLED' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} {f.label}</button>)}</div>}
    </div>
  )
}

function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}