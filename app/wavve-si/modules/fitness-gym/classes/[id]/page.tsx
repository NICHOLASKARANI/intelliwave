'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const BS: Record<string, string> = { BOOKED: 'bg-neutral-800/40 text-neutral-400', ATTENDED: 'bg-green-900/20 text-green-400', NO_SHOW: 'bg-amber-900/20 text-amber-400', CANCELLED: 'bg-red-900/20 text-red-400' }
export default function ClassDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/gym/classes/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function markBooking(bookingId: string, status: string) {
    setSaving(bookingId)
    try { await authedFetch('/api/wavve-si/gym/bookings/' + bookingId, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving('') }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-orange-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { gymClass: c, bookings } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/fitness-gym/classes" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{c.name}</h2><p className="text-sm text-neutral-500 mt-1">{new Date(c.startAt).toLocaleString('en-GB')} · {c.category} · {c.bookedCount}/{c.capacity} booked</p></div></div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <h3 className="text-sm font-bold mb-3">Bookings ({bookings.length})</h3>
        {bookings.length === 0 ? <div className="text-sm text-neutral-500 py-2">No bookings yet</div> : bookings.map((b: any) => (
          <div key={b.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
            <span className="font-bold">{b.memberName}</span>
            <span className="text-neutral-500">{b.memberPhone || '—'}</span>
            <span className={'ml-auto px-2 py-0.5 rounded ' + (BS[b.status] || '')}>{b.status}</span>
            {b.status === 'BOOKED' && <>
              <button onClick={() => markBooking(b.id, 'ATTENDED')} disabled={saving === b.id} className="p-1 text-green-400 hover:bg-green-900/20 rounded" title="Attended"><CheckCircle2 className="w-4 h-4" /></button>
              <button onClick={() => markBooking(b.id, 'NO_SHOW')} disabled={saving === b.id} className="p-1 text-amber-400 hover:bg-amber-900/20 rounded" title="No Show"><XCircle className="w-4 h-4" /></button>
            </>}
          </div>
        ))}
      </div>
    </div>
  )
}