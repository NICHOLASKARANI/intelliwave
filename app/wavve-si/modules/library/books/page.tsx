'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Library, Plus, Loader2, RefreshCw, Search, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function BooksPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/library/books' + (q ? '?q=' + encodeURIComponent(q) : '')); const j = await res.json(); setRows(j.books || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Library className="w-5 h-5 text-indigo-500" /> Catalogue</h2><p className="text-sm text-neutral-500 mt-1">All books and resources</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/library/books/new')} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Add Book</button>
      </div>

      <div className="flex gap-2 mb-4 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search title, author, ISBN..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" />
        </div>
        <button onClick={load} className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold">Search</button>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Title</th><th className="px-4 py-3">Author</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">ISBN</th><th className="px-4 py-3">Available</th><th className="px-4 py-3">Total</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No books in catalogue</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/library/books/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-bold">{r.title}</td>
                <td className="px-4 py-3 text-neutral-500">{r.author || '—'}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.category || '—'}</td>
                <td className="px-4 py-3 font-mono text-xs text-neutral-500">{r.isbn || '—'}</td>
                <td className="px-4 py-3 font-mono"><span className={r.availableCopies > 0 ? 'text-green-400' : 'text-red-400'}>{r.availableCopies}</span></td>
                <td className="px-4 py-3 font-mono text-neutral-500">{r.totalCopies}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}