'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, ClipboardList, User, Stethoscope, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Rx { id: string; prescriptionNumber: string; patientName: string; patientPhone: string | null; doctorName: string | null; doctorLicense: string | null; diagnosis: string | null; status: string; dispensedAt: string | null; notes: string | null; createdAt: string }
interface Item { id: string; productName: string; quantity: number; dosage: string | null; instructions: string | null; unitPrice: string; lineTotal: string; isControlled: boolean }

export default function PrescriptionDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [rx, setRx] = useState<Rx | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const res = await authedFetch('/api/wavve-si/pharmacy/prescriptions/' + params.id)
      if (!res.ok) throw new Error('Not found')
      const j = await res.json()
      setRx(j.prescription); setItems(j.items || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }

  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  async function changeStatus(newStatus: string) {
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/pharmacy/prescriptions/' + params.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error('Update failed')
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-emerald-500" /></div>
  if (error || !rx) return (
    <div>
      <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
      <Link href="/wavve-si/modules/pharmacy/prescriptions" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link>
    </div>
  )

  const total = items.reduce((s, it) => s + Number(it.lineTotal || 0), 0)

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/pharmacy/prescriptions" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1">
          <h2 className="text-xl font-bold">{rx.patientName}</h2>
          <p className="text-sm text-neutral-500 mt-1">{rx.prescriptionNumber} · {rx.status}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <InfoCard icon={User} label="Patient Phone" value={rx.patientPhone || '—'} />
        <InfoCard icon={Stethoscope} label="Doctor" value={rx.doctorName ? `${rx.doctorName}${rx.doctorLicense ? ' · ' + rx.doctorLicense : ''}` : '—'} />
        <InfoCard icon={ClipboardList} label="Diagnosis" value={rx.diagnosis || '—'} />
        <InfoCard icon={CheckCircle2} label="Dispensed At" value={rx.dispensedAt ? new Date(rx.dispensedAt).toLocaleString('en-GB') : '—'} />
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4">
        <h3 className="text-sm font-bold mb-3">Medications</h3>
        <table className="w-full text-sm">
          <thead className="text-xs uppercase text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
            <tr><th className="text-left py-2">Medication</th><th className="text-right py-2">Qty</th><th className="text-left py-2 pl-4">Dosage</th><th className="text-right py-2">Line total</th></tr>
          </thead>
          <tbody>
            {items.map(it => (
              <tr key={it.id} className="border-b border-neutral-100 dark:border-neutral-800/50">
                <td className="py-2">{it.productName}{it.isControlled && <span className="ml-2 text-[10px] uppercase bg-red-900/20 text-red-400 px-1.5 py-0.5 rounded">Controlled</span>}</td>
                <td className="py-2 text-right font-mono">{it.quantity}</td>
                <td className="py-2 pl-4 text-neutral-500">{it.dosage || '—'}</td>
                <td className="py-2 text-right font-mono">KES {Number(it.lineTotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={3} className="pt-3 text-right font-bold">Total</td><td className="pt-3 text-right font-mono font-bold">KES {total.toFixed(2)}</td></tr></tfoot>
        </table>
      </div>

      {rx.notes && <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 mb-4"><h3 className="text-xs font-bold uppercase text-neutral-500 mb-2">Notes</h3><p className="text-sm">{rx.notes}</p></div>}

      {rx.status === 'PENDING' && (
        <div className="flex gap-3">
          <button onClick={() => changeStatus('DISPENSED')} disabled={saving} className="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
            <CheckCircle2 className="w-4 h-4" /> Mark Dispensed
          </button>
          <button onClick={() => changeStatus('CANCELLED')} disabled={saving} className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
            <XCircle className="w-4 h-4" /> Cancel
          </button>
        </div>
      )}
    </div>
  )
}

function InfoCard({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <div className="flex items-center gap-2 mb-1"><Icon className="w-4 h-4 text-emerald-500" /><span className="text-xs uppercase text-neutral-500 font-bold">{label}</span></div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  )
}