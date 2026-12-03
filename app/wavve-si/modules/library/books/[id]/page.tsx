'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function BookDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/library/books/' + params.id); if (!res.ok) throw new Error('Not found'); setData(await res.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-indigo-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/library/books" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const b = data.book
  return (
    <div>
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/library/books" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{b.title}</h2><p className="text-sm text-neutral-500 mt-1">{b.author || '—'} · {b.isbn || 'No ISBN'}</p></div></div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500 mb-1">Available</p><p className="text-2xl font-bold font-mono text-green-400">{b.availableCopies}/{b.totalCopies}</p></div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500 mb-1">Category</p><p className="font-bold">{b.category || '—'}</p></div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><p className="text-xs uppercase text-neutral-500 mb-1">Location</p><p className="font-bold">{b.shelfLocation || '—'}</p></div>
      </div>

      {b.description && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 mb-4"><p className="text-xs uppercase text-neutral-500 mb-2">Description</p><p className="text-sm">{b.description}</p></div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
          <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-sm">Loan History ({data.loans.length})</h3><Link href={`/wavve-si/modules/library/loans/new?bookId=${b.id}`} className="text-xs font-bold text-indigo-400 flex items-center gap-1"><Plus className="w-3 h-3" /> Issue</Link></div>
          {data.loans.length === 0 ? <p className="text-xs text-neutral-500">No loans yet</p> : <div className="space-y-1">{data.loans.slice(0, 10).map((l: any) => <div key={l.id} className="p-2 rounded bg-neutral-50 dark:bg-neutral-800/50 text-xs"><p className="font-bold">{l.memberName}</p><p className="text-neutral-500">{new Date(l.borrowedAt).toLocaleDateString('en-GB')} · {l.status}</p></div>)}</div>}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
          <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-sm">Reservations ({data.reservations.length})</h3><Link href={`/wavve-si/modules/library/reservations/new?bookId=${b.id}`} className="text-xs font-bold text-amber-400 flex items-center gap-1"><Plus className="w-3 h-3" /> Reserve</Link></div>
          {data.reservations.length === 0 ? <p className="text-xs text-neutral-500">No reservations</p> : <div className="space-y-1">{data.reservations.slice(0, 10).map((r: any) => <div key={r.id} className="p-2 rounded bg-neutral-50 dark:bg-neutral-800/50 text-xs"><p className="font-bold">{r.memberName}</p><p className="text-neutral-500">{new Date(r.reservedAt).toLocaleDateString('en-GB')} · {r.status}</p></div>)}</div>}
        </div>
      </div>
    </div>
  )
}