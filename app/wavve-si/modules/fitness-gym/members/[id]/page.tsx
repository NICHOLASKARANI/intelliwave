'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Calendar, CheckSquare } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function MemberDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/gym/members/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-orange-500" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { member: m, memberships, bookings, attendance } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/fitness-gym/members" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">{m.name}</h2><p className="text-sm text-neutral-500">{m.phone || m.email || '—'} · {m.status}</p></div></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Calendar className="w-4 h-4 text-pink-500" /> Memberships ({memberships.length})</h3>
          {memberships.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : memberships.slice(0, 6).map((ms: any) => (
            <div key={ms.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs">
              <div className="flex items-center gap-2"><span className="font-bold">{ms.planName}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{ms.status}</span></div>
              <div className="text-neutral-500 mt-0.5">{new Date(ms.startAt).toLocaleDateString('en-GB')} → {new Date(ms.endAt).toLocaleDateString('en-GB')} · {ms.paymentStatus}</div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><CheckSquare className="w-4 h-4 text-cyan-500" /> Recent Check-ins ({attendance.length})</h3>
          {attendance.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : attendance.slice(0, 8).map((a: any) => (
            <div key={a.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
              <span className="text-neutral-500">{new Date(a.checkInAt).toLocaleString('en-GB')}</span>
              <span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{a.method}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        <h3 className="text-sm font-bold mb-3">Class Bookings ({bookings.length})</h3>
        {bookings.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : bookings.slice(0, 10).map((b: any) => (
          <div key={b.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
            <span className="text-neutral-500 w-32">{new Date(b.classStartAt).toLocaleDateString('en-GB')}</span>
            <span className="font-bold">{b.className}</span>
            <span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{b.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}