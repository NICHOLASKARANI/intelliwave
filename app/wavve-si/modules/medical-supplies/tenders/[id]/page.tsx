'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus, FileText } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function TenderDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [showBid, setShowBid] = useState(false)
  const [bid, setBid] = useState({ supplierName: '', bidAmount: '', deliveryDays: '', complianceNotes: '' })

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/medical-supplies/tenders/' + params.id); if (!res.ok) throw new Error('Not found'); setData(await res.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus(status: string) {
    setSaving(true)
    try { await authedFetch('/api/wavve-si/medical-supplies/tenders/' + params.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); await load() } catch {} finally { setSaving(false) }
  }

  async function addBid() {
    if (!bid.supplierName || !bid.bidAmount) return
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/medical-supplies/tenders/' + params.id + '/bids', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...bid, bidAmount: parseFloat(bid.bidAmount), deliveryDays: bid.deliveryDays ? parseInt(bid.deliveryDays) : null }) })
      if (res.ok) { setBid({ supplierName: '', bidAmount: '', deliveryDays: '', complianceNotes: '' }); setShowBid(false); await load() }
    } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-teal-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/medical-supplies/tenders" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const t = data.tender
  return (
    <div>
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/medical-supplies/tenders" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{t.title}</h2><p className="text-sm text-neutral-500 mt-1">{t.tenderNumber} · {t.status}</p></div>{t.status === 'DRAFT' && <button onClick={() => changeStatus('PUBLISHED')} disabled={saving} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm">Publish</button>}{t.status === 'EVALUATING' && <button onClick={() => changeStatus('AWARDED')} disabled={saving} className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm">Mark Awarded</button>}</div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4">
        {t.description && <p className="text-sm mb-3">{t.description}</p>}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div><p className="text-xs uppercase text-neutral-500">Value</p><p className="font-bold">{t.estimatedValue ? `${t.currency} ${Number(t.estimatedValue).toLocaleString()}` : '—'}</p></div>
          <div><p className="text-xs uppercase text-neutral-500">Category</p><p className="font-bold">{t.category || '—'}</p></div>
          <div><p className="text-xs uppercase text-neutral-500">Closing</p><p className="font-bold text-xs">{t.closingAt ? new Date(t.closingAt).toLocaleString('en-GB') : '—'}</p></div>
          <div><p className="text-xs uppercase text-neutral-500">Bids</p><p className="font-bold">{data.bids.length}</p></div>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-sm flex items-center gap-2"><FileText className="w-4 h-4 text-teal-500" /> Bids ({data.bids.length})</h3>{(t.status === 'PUBLISHED' || t.status === 'EVALUATING') && <button onClick={() => setShowBid(true)} className="text-xs font-bold text-teal-400 flex items-center gap-1"><Plus className="w-3 h-3" /> Add Bid</button>}</div>

        {showBid && <div className="mb-4 p-3 rounded-lg bg-teal-900/10 border border-teal-800/30">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <input placeholder="Supplier *" value={bid.supplierName} onChange={e => setBid({...bid, supplierName: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
            <input placeholder="Amount *" type="number" value={bid.bidAmount} onChange={e => setBid({...bid, bidAmount: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
            <input placeholder="Delivery days" value={bid.deliveryDays} onChange={e => setBid({...bid, deliveryDays: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
            <button onClick={addBid} disabled={saving} className="px-3 py-2 rounded-lg bg-teal-600 text-white text-sm font-bold disabled:opacity-50">Submit</button>
          </div>
        </div>}

        {data.bids.length === 0 ? <p className="text-xs text-neutral-500">No bids yet</p> : (
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-neutral-500 border-b"><tr><th className="text-left py-2">Supplier</th><th className="text-left py-2">Amount</th><th className="text-left py-2">Delivery</th><th className="text-left py-2">Status</th></tr></thead>
            <tbody>{data.bids.map((b: any) => <tr key={b.id} className="border-b border-neutral-100 dark:border-neutral-800/50"><td className="py-2">{b.supplierName}</td><td className="py-2 font-mono">{b.currency} {Number(b.bidAmount).toLocaleString()}</td><td className="py-2 text-neutral-500">{b.deliveryDays ? `${b.deliveryDays} days` : '—'}</td><td className="py-2"><span className="px-2 py-0.5 rounded text-xs bg-teal-900/20 text-teal-400">{b.status}</span></td></tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  )
}