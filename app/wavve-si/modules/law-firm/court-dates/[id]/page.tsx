'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CourtDateDetailPage({ params }: { params: { id: string } }) {
  const [c, setC] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/law/court-dates/' + params.id); if (!r.ok) throw new Error('Not found'); const j = await r.json(); setC(j.courtDate) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function setStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/law/court-dates/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } finally { setSaving(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-slate-400" /></div>
  if (!c) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/law-firm/court-dates" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{c.title}</h2><p className="text-sm text-neutral-500 mt-1">{c.matterNumber} · {c.kind} · {c.status}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Info label="When" value={new Date(c.scheduledAt).toLocaleString('en-GB')} />
        <Info label="Court" value={c.court || '—'} />
        <Info label="Judge" value={c.judge || '—'} />
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['SCHEDULED','COMPLETED','ADJOURNED','CANCELLED'].map(s => <button key={s} onClick={() => setStatus(s)} disabled={saving || c.status === s} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (c.status === s ? 'bg-slate-600 text-white border-slate-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s}</button>)}
      </div>
      {c.notes && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Notes</h3><p className="text-sm whitespace-pre-wrap">{c.notes}</p></div>}
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}