'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CatalogDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ entry: null, endpoints: [], credentials: [], calls: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [method, setMethod] = useState('GET'); const [path, setPath] = useState('')
  const [credLabel, setCredLabel] = useState(''); const [secret, setSecret] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/api-integration/catalog/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function addEndpoint() {
    if (!path) return; setBusy(true)
    try { const r = await authedFetch('/api/wavve-si/api-integration/endpoints', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ catalogId: params.id, method, path }) }); if (!r.ok) throw new Error('Failed'); setPath(''); await load() } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }
  async function addCredential() {
    if (!credLabel || !secret) return; setBusy(true)
    try { const r = await authedFetch('/api/wavve-si/api-integration/credentials', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ catalogId: params.id, label: credLabel, secret }) }); if (!r.ok) throw new Error('Failed'); setCredLabel(''); setSecret(''); await load() } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-sky-500" /></div>
  if (!data.entry) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/api-enterprise-integration/catalog" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.entry.name}</h2><p className="text-sm text-neutral-500 font-mono">{data.entry.code} · {data.entry.category} · {data.entry.authType}</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <a href={data.entry.baseUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-sky-400 hover:underline break-all font-mono">{data.entry.baseUrl}</a>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Add Endpoint</h3>
          <div className="flex gap-2 flex-wrap mb-3">
            <select value={method} onChange={e => setMethod(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select>
            <input value={path} onChange={e => setPath(e.target.value)} placeholder="/transaction/initialize" className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
            <button onClick={addEndpoint} disabled={busy || !path} className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
          </div>
          {data.endpoints.length === 0 ? <div className="text-xs text-neutral-500">No endpoints</div> : data.endpoints.map((e: any) => (<div key={e.id} className="text-xs py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2"><span className="font-mono font-bold">{e.method}</span><span className="font-mono">{e.path}</span><span className="ml-auto text-neutral-400">{e.rateLimitRpm} rpm</span></div>))}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Add Credential</h3>
          <div className="space-y-2 mb-3">
            <input value={credLabel} onChange={e => setCredLabel(e.target.value)} placeholder="Label" className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input value={secret} onChange={e => setSecret(e.target.value)} placeholder="Secret (stored encrypted)" type="password" className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
            <button onClick={addCredential} disabled={busy || !credLabel || !secret} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add Credential</button>
          </div>
          {data.credentials.length === 0 ? <div className="text-xs text-neutral-500">No credentials</div> : data.credentials.map((c: any) => (<div key={c.id} className="text-xs py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2"><span className="font-bold">{c.label}</span><span className="text-neutral-500">{c.authType}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{c.status}</span></div>))}
        </div>
      </div>
      <h3 className="text-sm font-bold mb-2">Recent Calls ({data.calls.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs text-neutral-500"><th className="px-4 py-2">Method</th><th className="px-4 py-2">Path</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Duration</th><th className="px-4 py-2">Cost</th></tr></thead>
          <tbody>
            {data.calls.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-neutral-500 text-xs">No calls logged</td></tr>}
            {data.calls.map((l: any) => (<tr key={l.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-2 font-mono text-xs">{l.method}</td><td className="px-4 py-2 font-mono text-xs">{l.path}</td><td className="px-4 py-2 font-mono text-xs">{l.statusCode ?? '—'}</td><td className="px-4 py-2 font-mono text-xs">{l.durationMs ?? '—'}ms</td><td className="px-4 py-2 font-mono text-xs">{l.costKes ?? '—'}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}