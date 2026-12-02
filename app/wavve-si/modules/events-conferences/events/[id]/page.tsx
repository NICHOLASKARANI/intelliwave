'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Calendar } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function EventDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    (async () => {
      setLoading(true)
      try {
        const res = await authedFetch('/api/wavve-si/events/' + params.id)
        if (!res.ok) throw new Error('Not found')
        setData(await res.json())
      } catch (e: any) { setError(e.message) } finally { setLoading(false) }
    })()
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-rose-500" /></div>
  if (error || !data) return (
    <div>
      <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
      <Link href="/wavve-si/modules/events-conferences/events" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link>
    </div>
  )
  const ev = data.event
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/events-conferences/events" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Calendar className="w-5 h-5 text-rose-500" /> {ev.title}</h2>
          <p className="text-sm text-neutral-500 mt-1">{ev.type} | {new Date(ev.startDate).toLocaleDateString('en-GB')} - {new Date(ev.endDate).toLocaleDateString('en-GB')} | {ev.status}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card label="Venue" value={ev.virtual ? 'Virtual' : (ev.venue || '-')} />
        <Card label="Capacity" value={ev.capacity || 'Unlimited'} />
        <Card label="Registrations" value={String((data.registrations||[]).length)} />
        <Card label="Description" value={ev.description || '-'} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ListCard title="Ticket Types" rows={data.ticketTypes||[]} render={(r:any) => `${r.name} - KES ${r.price} (${r.soldCount} sold)`} />
        <ListCard title="Sessions" rows={data.sessions||[]} render={(r:any) => `${r.title} - ${new Date(r.startTime).toLocaleString('en-GB')}`} />
        <ListCard title="Speakers" rows={data.speakers||[]} render={(r:any) => r.fullName + (r.title ? ' (' + r.title + ')' : '')} />
        <ListCard title="Recent Registrations" rows={data.registrations||[]} render={(r:any) => `${r.attendeeName} - ${r.paymentStatus}`} />
      </div>
    </div>
  )
}
function Card({ label, value }: { label: string; value: string }) {
  return <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase text-neutral-500 font-bold mb-1">{label}</div><div className="text-sm font-medium">{value}</div></div>
}
function ListCard({ title, rows, render }: { title: string; rows: any[]; render: (r:any) => string }) {
  return (
    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <h3 className="text-sm font-bold mb-2">{title} ({rows.length})</h3>
      {rows.length === 0 ? <p className="text-xs text-neutral-500">None</p> : (
        <ul className="space-y-1">
          {rows.slice(0,5).map((r:any) => <li key={r.id} className="text-xs text-neutral-400">- {render(r)}</li>)}
          {rows.length > 5 && <li className="text-xs text-neutral-500 italic">and {rows.length - 5} more</li>}
        </ul>
      )}
    </div>
  )
}