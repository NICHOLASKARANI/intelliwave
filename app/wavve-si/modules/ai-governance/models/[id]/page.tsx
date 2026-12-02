'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ModelDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ model: null, versions: [], evaluations: [], incidents: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(''); const [versionDesc, setVersionDesc] = useState('')
  const [evalName, setEvalName] = useState(''); const [evalType, setEvalType] = useState('ACCURACY'); const [threshold, setThreshold] = useState('')
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/ai-governance/models/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function addVersion() {
    if (!version) return; setBusy(true)
    try { const r = await authedFetch('/api/wavve-si/ai-governance/versions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelId: params.id, version, description: versionDesc || null }) }); if (!r.ok) throw new Error('Failed'); setVersion(''); setVersionDesc(''); await load() } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }
  async function addEval() {
    if (!evalName) return; setBusy(true)
    try { const r = await authedFetch('/api/wavve-si/ai-governance/evaluations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelId: params.id, name: evalName, evalType, threshold: threshold ? Number(threshold) : null }) }); if (!r.ok) throw new Error('Failed'); setEvalName(''); setThreshold(''); await load() } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-violet-500" /></div>
  if (!data.model) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/ai-governance/models" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.model.name}</h2><p className="text-sm text-neutral-500 font-mono">{data.model.code} · {data.model.modelType} · {data.model.provider} · {data.model.riskLevel}</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-3">Add Version</h3>
        <div className="flex gap-2 flex-wrap">
          <input value={version} onChange={e => setVersion(e.target.value)} placeholder="v1.0" className="w-24 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" />
          <input value={versionDesc} onChange={e => setVersionDesc(e.target.value)} placeholder="Description" className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <button onClick={addVersion} disabled={busy || !version} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
        {data.versions.length > 0 && <div className="mt-3 space-y-1">{data.versions.map((v: any) => (<div key={v.id} className="text-xs py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2"><span className="font-mono font-bold">{v.version}</span><span className="text-neutral-500">{v.description || '—'}</span><span className="ml-auto text-neutral-400">{new Date(v.createdAt).toLocaleDateString('en-GB')}</span></div>))}</div>}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-3">Add Evaluation</h3>
        <div className="flex gap-2 flex-wrap">
          <input value={evalName} onChange={e => setEvalName(e.target.value)} placeholder="Bias check" className="flex-1 min-w-[140px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <select value={evalType} onChange={e => setEvalType(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm"><option>ACCURACY</option><option>FAIRNESS</option><option>SAFETY</option><option>ROBUSTNESS</option><option>LATENCY</option><option>COST</option></select>
          <input type="number" step="0.01" value={threshold} onChange={e => setThreshold(e.target.value)} placeholder="Threshold" className="w-28 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <button onClick={addEval} disabled={busy || !evalName} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
        {data.evaluations.length > 0 && <div className="mt-3 space-y-1">{data.evaluations.map((e: any) => (<div key={e.id} className="text-xs py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2"><span className="font-bold">{e.name}</span><span className="text-neutral-500">{e.evalType}</span>{e.threshold != null && <span className="ml-auto font-mono">≥{e.threshold}</span>}</div>))}</div>}
      </div>
      <h3 className="text-sm font-bold mb-2">Open Incidents ({data.incidents.filter((x: any) => x.status === 'OPEN').length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        {data.incidents.length === 0 ? <div className="text-sm text-neutral-500 py-2">No incidents</div> : data.incidents.map((i: any) => (
          <div key={i.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2">
            <span className="px-2 py-1 rounded text-xs font-bold bg-red-900/20 text-red-400">{i.severity}</span>
            <span className="font-bold text-sm">{i.title}</span>
            <span className="ml-auto px-2 py-0.5 rounded text-xs bg-neutral-800/40">{i.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}