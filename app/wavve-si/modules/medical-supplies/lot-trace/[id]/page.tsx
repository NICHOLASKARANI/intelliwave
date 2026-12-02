'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, ScanBarcode } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function LotTraceDetailPage({ params }: { params: { id: string } }) {
  const [t, setT] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/medical-supplies/lot-trace/' + params.id); if (!res.ok) throw new Error('Not found'); const j = await res.json(); setT(j.trace) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (error || !t) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/medical-supplies/lot-trace" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/medical-supplies/lot-trace" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold flex items-center gap-2"><ScanBarcode className="w-5 h-5 text-emerald-500" /> {t.batchNumber}</h2><p className="text-sm text-neutral-500 mt-1">{t.productName}</p></div></div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Row label="Supplier" value={t.supplierName || '—'} />
          <Row label="Status" value={t.status.replace('_',' ')} />
          <Row label="Quantity" value={t.quantity || '—'} />
          <Row label="Received At" value={t.receivedAt ? new Date(t.receivedAt).toLocaleDateString('en-GB') : '—'} />
          <Row label="Expiry Date" value={t.expiryDate ? new Date(t.expiryDate).toLocaleDateString('en-GB') : '—'} />
          <Row label="Patient" value={t.patientName || '—'} />
        </div>
        {t.dispensedAt && <Row label="Dispensed At" value={new Date(t.dispensedAt).toLocaleString('en-GB')} />}
        {t.notes && <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800"><p className="text-xs uppercase text-neutral-500 mb-1">Notes</p><p className="text-sm">{t.notes}</p></div>}
      </div>
    </div>
  )
}

function Row({ label, value }: any) {
  return <div><p className="text-xs uppercase text-neutral-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
}