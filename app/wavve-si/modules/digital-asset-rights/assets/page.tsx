'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Image as ImageIcon, Plus, Loader2, RefreshCw, AlertCircle, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SC: Record<string, string> = { ACTIVE: 'bg-emerald-900/20 text-emerald-400', ARCHIVED: 'bg-neutral-800/40 text-neutral-400', DRAFT: 'bg-amber-900/20 text-amber-400' }

export default function AssetsListPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [q, setQ] = useState(''); const [status, setStatus] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status); if (q) params.set('q', q)
      const r = await authedFetch('/api/wavve-si/digital-assets/assets?' + params)
      if (!r.ok) throw new Error('Failed')
      const j = await r.json(); setRows(j.assets || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><ImageIcon className="w-5 h-5 text-fuchsia-500" /> Assets</h2><p className="text-sm text-neutral-500 mt-1">Media library (URL references)</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/digital-asset-rights/assets/new')} className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Add Asset</button>
      </div>
      <div className="flex gap-2 mb-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} placeholder="Search assets…" className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
        </div>
        {['', 'ACTIVE', 'ARCHIVED', 'DRAFT'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-fuchsia-600 text-white border-fuchsia-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Title</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Versions</th><th className="px-4 py-3">Licenses</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-fuchsia-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No assets yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/digital-asset-rights/assets/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-bold">{r.title}<div className="text-xs text-neutral-500 font-mono line-clamp-1">{r.externalUrl}</div></td>
                <td className="px-4 py-3 text-neutral-500">{r.mediaType}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold ' + (SC[r.status] || '')}>{r.status}</span></td>
                <td className="px-4 py-3 font-mono">{r.versionCount}</td>
                <td className="px-4 py-3 font-mono">{r.activeLicenses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}