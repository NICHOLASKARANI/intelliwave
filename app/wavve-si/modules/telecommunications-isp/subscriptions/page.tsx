'use client'
import { useEffect, useState } from 'react'
import { Cable, Plus, Loader2, RefreshCw, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SubscriptionsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [subs, setSubs] = useState<any[]>([])
  const [plans, setPlans] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ subscriberId: '', planId: '', monthlyFee: '', routerSerial: '' })

  async function load() {
    setLoading(true); setError('')
    try {
      const [a, b, c] = await Promise.all([
        authedFetch('/api/wavve-si/isp/subscriptions').then(r=>r.json()),
        authedFetch('/api/wavve-si/isp/subscribers').then(r=>r.json()),
        authedFetch('/api/wavve-si/isp/plans').then(r=>r.json()),
      ])
      setRows(a.subscriptions || []); setSubs(b.subscribers || []); setPlans(c.plans || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!form.subscriberId || !form.planId || !form.monthlyFee) { setError('All fields required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/isp/subscriptions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, monthlyFee: Number(form.monthlyFee) }),
      })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setForm({ subscriberId: '', planId: '', monthlyFee: '', routerSerial: '' })
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function changeStatus(id: string, status: string) {
    try {
      await authedFetch('/api/wavve-si/isp/subscriptions', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) })
      await load()
    } catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Cable className="w-5 h-5 text-green-500" /> Subscriptions</h2>
          <p className="text-sm text-neutral-500 mt-1">Active and historical subscriber plans</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Subscription
        </button>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-4">
          <h3 className="text-sm font-bold">Create Subscription</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={form.subscriberId} onChange={e=>setForm({...form, subscriberId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">— Select Subscriber —</option>
              {subs.map((s: any) => <option key={s.id} value={s.id}>{s.fullName} ({s.phone})</option>)}
            </select>
            <select value={form.planId} onChange={e=>{const p = plans.find((x:any)=>x.id===e.target.value); setForm({...form, planId: e.target.value, monthlyFee: p ? String(p.price) : form.monthlyFee})}} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">— Select Plan —</option>
              {plans.map((p: any) => <option key={p.id} value={p.id}>{p.name} · {p.speedMbps}Mbps · KES {p.price}</option>)}
            </select>
            <input type="number" placeholder="Monthly fee (KES)" value={form.monthlyFee} onChange={e=>setForm({...form, monthlyFee:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Router serial (optional)" value={form.routerSerial} onChange={e=>setForm({...form, routerSerial:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Subscriber</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3 text-right">Monthly</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-green-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No subscriptions yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.subscriberName}</td>
                <td className="px-4 py-3 text-neutral-500">{r.planName} · {r.speedMbps}Mbps</td>
                <td className="px-4 py-3 text-right font-mono">KES {Number(r.monthlyFee).toFixed(2)}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.status === 'ACTIVE' ? 'bg-green-900/20 text-green-400' : 'bg-neutral-900/20 text-neutral-400')}>{r.status}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.status === 'ACTIVE' && <button onClick={() => changeStatus(r.id, 'SUSPENDED')} className="text-xs text-amber-400 hover:underline">Suspend</button>}
                  {r.status === 'SUSPENDED' && <button onClick={() => changeStatus(r.id, 'ACTIVE')} className="text-xs text-green-400 hover:underline">Resume</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}