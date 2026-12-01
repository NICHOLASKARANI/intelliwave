'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function PlanDetailPage({ params }: { params: { id: string } }) {
  const [p, setP] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/gym/plans/' + params.id).then(r => { if (!r.ok) throw new Error('Not found'); return r.json() }).then(j => setP(j.plan)).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-orange-500" /></div>
  if (!p) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><Link href="/wavve-si/modules/fitness-gym/plans" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">{p.name}</h2><p className="text-sm text-neutral-500">{p.kind} · {p.isActive ? 'Active' : 'Inactive'}</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Info label="Price" value={'KES ' + Number(p.priceKes).toFixed(2)} />
        <Info label="Duration" value={p.durationDays + ' days'} />
        <Info label="Class Credits" value={String(p.classCredits)} />
      </div>
      {p.description && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Description</h3><p className="text-sm">{p.description}</p></div>}
    </div>
  )
}
function Info({ label, value }: { label: string; value: string }) {
  return (<div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="text-xs uppercase font-bold text-neutral-500 mb-1">{label}</div><div className="text-sm">{value}</div></div>)
}