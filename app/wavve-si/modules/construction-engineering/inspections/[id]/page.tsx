'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function InspectionDetailPage({ params }: { params: { id: string } }) {
  const [i, setI] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/construction/inspections/' + params.id); if (!r.ok) throw new Error('Not found'); const j = await r.json(); setI(j.inspection) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function setResult(result: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/construction/inspections/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ result }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-yellow-500" /></div>
  if (!i) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/construction-engineering/inspections" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{i.title}</h2><p className="text-sm text-neutral-500 mt-1">{i.projectCode} · {i.siteName || '—'} · {i.type}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Info label="Result" value={i.result} />
        <Info label="Inspected By" value={i.inspectedBy || '—'} />
        <Info label="Date" value={new Date(i.inspectedAt).toLocaleDateString('en-GB')} />
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['PENDING','PASSED','FAILED','CONDITIONAL'].map(r => <button key={r} onClick={() => setResult(r)} disabled={saving || i.result === r} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (i.result === r ? 'bg-yellow-600 text-white border-yellow-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{r}</button>)}
      </div>
      {i.findings && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Findings</h3><p className="text-sm whitespace-pre-wrap">{i.findings}</p></div>}
      {i.photoUrls && i.photoUrls.length > 0 && <div className="mt-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Photos</h3><div className="grid grid-cols-2 md:grid-cols-4 gap-2">{i.photoUrls.map((u: string, idx: number) => <a key={idx} href={u} target="_blank" rel="noopener noreferrer" className="text-xs text-yellow-400 hover:underline break-all">{u}</a>)}</div></div>}
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}