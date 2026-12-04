'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, FolderOpen } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function ClientDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/law/clients/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-slate-400" /></div>
  if (!data) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const { client: c, matters, invoices } = data
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/law-firm/clients" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">{c.name}</h2><p className="text-sm text-neutral-500">{c.kind} · {c.phone || c.email || '—'}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Info label="ID Number" value={c.idNumber || '—'} />
        <Info label="KRA PIN" value={c.kraPin || '—'} />
        <Info label="Address" value={c.address || '—'} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><FolderOpen className="w-4 h-4 text-emerald-500" /> Matters ({matters.length})</h3>
          {matters.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : matters.slice(0, 10).map((m: any) => (<div key={m.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-mono text-slate-400">{m.matterNumber}</span><span className="font-bold">{m.title}</span><span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{m.status}</span></div></div>))}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Invoices ({invoices.length})</h3>
          {invoices.length === 0 ? <div className="text-sm text-neutral-500 py-2">None</div> : invoices.slice(0, 10).map((i: any) => (<div key={i.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 text-xs"><div className="flex items-center gap-2"><span className="font-mono">{i.invoiceNumber}</span><span className="ml-auto font-mono text-emerald-400">KES {Number(i.totalKes).toFixed(0)}</span><span className="px-2 py-0.5 rounded bg-neutral-800/40">{i.status}</span></div></div>))}
        </div>
      </div>
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}