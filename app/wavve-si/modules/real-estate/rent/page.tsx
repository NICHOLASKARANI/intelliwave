'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DollarSign, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const COLORS: Record<string,string> = { PENDING: 'bg-amber-900/20 text-amber-400', PARTIAL: 'bg-blue-900/20 text-blue-400', PAID: 'bg-green-900/20 text-green-400', OVERDUE: 'bg-red-900/20 text-red-400', WAIVED: 'bg-neutral-900/20 text-neutral-400' }

export default function RentPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [leases, setLeases] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [f, setF] = useState({ leaseId: '', period: '', amountDue: '', dueDate: '' })

  async function load() {
    setLoading(true)
    try {
      const [r, l] = await Promise.all([
        authedFetch('/api/wavve-si/real-estate/rent').then(r => r.json()),
        authedFetch('/api/wavve-si/real-estate/leases?status=ACTIVE').then(r => r.json()),
      ])
      setRows(r.payments || []); setLeases(l.leases || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  async function createRent() {
    if (!f.leaseId || !f.period || !f.amountDue || !f.dueDate) return
    setSaving(true)
    try { await authedFetch('/api/wavve-si/real-estate/rent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, amountDue: parseFloat(f.amountDue) }) }); setF({ leaseId: '', period: '', amountDue: '', dueDate: '' }); setShowForm(false); await load() } catch {} finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><DollarSign className="w-5 h-5 text-amber-500" /> Rent Payments</h2><p className="text-sm text-neutral-500 mt-1">Rent tracking and collection</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Rent Invoice</button>
      </div>

      {showForm && <div className="mb-4 p-4 rounded-xl border border-amber-800/40 bg-amber-900/10">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <select value={f.leaseId} onChange={e => setF({...f, leaseId: e.target.value})} className="md:col-span-2 px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm"><option value="">Select lease...</option>{leases.map((l: any) => <option key={l.id} value={l.id}>{l.leaseNumber} — {l.tenantName}</option>)}</select>
          <input placeholder="Period (e.g. Jan 2026)" value={f.period} onChange={e => setF({...f, period: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Amount" type="number" value={f.amountDue} onChange={e => setF({...f, amountDue: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input type="date" value={f.dueDate} onChange={e => setF({...f, dueDate: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
        </div>
        <button onClick={createRent} disabled={saving} className="mt-2 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-bold disabled:opacity-50">Create</button>
      </div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Tenant</th><th className="px-4 py-3">Property</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Amount Due</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-neutral-500"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-500" /> No rent invoices</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/real-estate/rent/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-bold">{r.tenantName}</td>
                <td className="px-4 py-3 text-neutral-500 text-xs">{r.propertyTitle}</td>
                <td className="px-4 py-3 text-neutral-500">{r.period}</td>
                <td className="px-4 py-3 font-mono">{r.currency} {Number(r.amountDue).toLocaleString()}</td>
                <td className="px-4 py-3 font-mono text-green-400">{r.currency} {Number(r.amountPaid).toLocaleString()}</td>
                <td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs font-bold ' + (COLORS[r.status] || '')}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}