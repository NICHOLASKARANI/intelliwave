'use client'
import { useEffect, useState } from 'react'
import { Users, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function RegistrationsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [events, setEvents] = useState<any[]>([])
  const [tickets, setTickets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ eventId: '', ticketTypeId: '', attendeeName: '', attendeeEmail: '', attendeePhone: '', quantity: 1 })

  async function load() {
    setLoading(true)
    try {
      const [a, b] = await Promise.all([
        authedFetch('/api/wavve-si/events/registrations').then(r=>r.json()),
        authedFetch('/api/wavve-si/events').then(r=>r.json()),
      ])
      setRows(a.registrations || []); setEvents(b.events || [])
    } catch {} finally { setLoading(false) }
  }
  async function loadTickets(eventId: string) {
    if (!eventId) { setTickets([]); return }
    try { const r = await authedFetch('/api/wavve-si/events/ticket-types?eventId=' + eventId); const j = await r.json(); setTickets(j.ticketTypes || []) }
    catch {}
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.eventId || !f.attendeeName.trim()) { setError('Event and attendee name required'); return }
    setSaving(true)
    try {
      const ticket = tickets.find((t:any) => t.id === f.ticketTypeId)
      const total = ticket ? Number(ticket.price) * Number(f.quantity) : 0
      const res = await authedFetch('/api/wavve-si/events/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, quantity: Number(f.quantity), totalAmount: total }) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ eventId: '', ticketTypeId: '', attendeeName: '', attendeeEmail: '', attendeePhone: '', quantity: 1 })
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  async function markPaid(id: string) {
    try { await authedFetch('/api/wavve-si/events/registrations', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, paymentStatus: 'PAID' }) }); await load() }
    catch {}
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-rose-500" /> Registrations</h2>
          <p className="text-sm text-neutral-500 mt-1">Attendee registrations across all events</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> Register Attendee
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <select value={f.eventId} onChange={e=>{setF({...f, eventId:e.target.value}); loadTickets(e.target.value)}} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Event -</option>
            {events.map((e:any) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
          {tickets.length > 0 && (
            <select value={f.ticketTypeId} onChange={e=>setF({...f, ticketTypeId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option value="">- No ticket type -</option>
              {tickets.map((t:any) => <option key={t.id} value={t.id}>{t.name} - KES {t.price}</option>)}
            </select>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Attendee name *" value={f.attendeeName} onChange={e=>setF({...f, attendeeName:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Email" value={f.attendeeEmail} onChange={e=>setF({...f, attendeeEmail:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Phone" value={f.attendeePhone} onChange={e=>setF({...f, attendeePhone:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Quantity" value={f.quantity} onChange={e=>setF({...f, quantity: Number(e.target.value) || 1})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Register
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Event</th><th className="px-4 py-3">Attendee</th><th className="px-4 py-3">Ticket</th><th className="px-4 py-3 text-right">Qty</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3"></th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-rose-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No registrations yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 text-xs">{r.eventTitle}</td>
                <td className="px-4 py-3 font-bold">{r.attendeeName}</td>
                <td className="px-4 py-3 text-xs">{r.ticketName || '-'}</td>
                <td className="px-4 py-3 text-right font-mono">{r.quantity}</td>
                <td className="px-4 py-3 text-right font-mono">KES {Number(r.totalAmount).toFixed(2)}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded text-xs ' + (r.paymentStatus === 'PAID' ? 'bg-green-900/20 text-green-400' : 'bg-amber-900/20 text-amber-400')}>{r.paymentStatus}</span></td>
                <td className="px-4 py-3 text-right">
                  {r.paymentStatus === 'UNPAID' && <button onClick={() => markPaid(r.id)} className="text-xs text-green-400 hover:underline">Mark Paid</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}