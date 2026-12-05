'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function CategoryDetailPage({ params }: { params: { id: string } }) {
  const [c, setC] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/issues/categories/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(j => setC(j.category)).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-red-500" /></div>
  if (!c) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/issue-resolution-hub/categories" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">{c.name}</h2><p className="text-sm text-neutral-500">{c.code} · {c.kind} · {c.isActive ? 'Active' : 'Inactive'}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Info label="SLA Hours" value={c.defaultSlaHours + 'h'} />
        <Info label="Default Priority" value={c.defaultPriority} />
        <Info label="Created" value={new Date(c.createdAt).toLocaleDateString('en-GB')} />
      </div>
      {c.description && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Description</h3><p className="text-sm">{c.description}</p></div>}
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}