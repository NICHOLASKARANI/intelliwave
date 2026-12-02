'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, Plus, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CatalogPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [category, setCategory] = useState('')
  async function load() { setLoading(true); setError(''); try { const r = await authedFetch('/api/wavve-si/api-integration/catalog' + (category ? '?category=' + category : '')); if (!r.ok) throw new Error('Failed'); const j = await r.json(); setRows(j.entries || []) } catch (e: any) { setError(e.message) } finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [category])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><BookOpen className="w-5 h-5 text-sky-500" /> API Catalog</h2><p className="text-sm text-neutral-500 mt-1">Registered external APIs</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/api-enterprise-integration/catalog/new')} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {['', 'PAYMENTS', 'SMS', 'MAPS', 'AI', 'ERP', 'GENERAL'].map(s => <button key={s} onClick={() => setCategory(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (category === s ? 'bg-sky-600 text-white border-sky-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Base URL</th><th className="px-4 py-3">Endpoints</th><th className="px-4 py-3">Credentials</th><th className="px-4 py-3">Calls</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-sky-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500">No catalog entries yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/api-enterprise-integration/catalog/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-sky-400">{r.code}</td>
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-xs font-mono truncate max-w-xs">{r.baseUrl}</td>
                <td className="px-4 py-3 font-mono">{r.endpointCount}</td>
                <td className="px-4 py-3 font-mono">{r.activeCredentials}</td>
                <td className="px-4 py-3 font-mono">{r.callCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}