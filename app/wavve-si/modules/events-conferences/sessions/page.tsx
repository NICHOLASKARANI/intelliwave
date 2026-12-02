'use client'
import { useEffect, useState } from 'react'
import { CalendarDays, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SessionsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [events, setEvents] = useState<any[]>([])
  const [speakers, setSpeakers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ eventId: '', title: '', description: '', room: '', startTime: '', endTime: '', capacity: '', speakerId: '' })

  async function load() {
    setLoading(true)
    try {
      const [a, b, c] = await Promise.all([
        authedFetch('/api/wavve-si/events/sessions').then(r=>r.json()),
        authedFetch('/api/wavve-si/events').then(r=>r.json()),
        authedFetch('/api/wavve-si/events/speakers').then(r=>r.json()),
      ])
      setRows(a.sessions || []); setEvents(b.events || []); setSpeakers(c.speakers || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setError('')
    if (!f.eventId || !f.title.trim() || !f.startTime || !f.endTime) { setError('Event, title, start, end required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/events/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, capacity: f.capacity ? Number(f.capacity) : null, speakerId: f.speakerId || null }) })
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Failed') }
      setShowForm(false); setF({ eventId: '', title: '', description: '', room: '', startTime: '', endTime: '', capacity: '', speakerId: '' })
      await load()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><CalendarDays className="w-5 h-5 text-rose-500" /> Sessions</h2>
          <p className="text-sm text-neutral-500 mt-1">Breakout sessions and workshops</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Session
        </button>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm">{error}</div>}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-3">
          <select value={f.eventId} onChange={e=>setF({...f, eventId:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
            <option value="">- Select Event -</option>
            {events.map((e:any) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
          <input placeholder="Title *" value={f.title} onChange={e=>setF({...f, title:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input type="datetime-local" placeholder="Start *" value={f.startTime} onChange={e=>setF({...f, startTime:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="datetime-local" placeholder="End *" value={f.endTime} onChange={e=>setF({...f, endTime:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Room" value={f.room} onChange={e=>setF({...f, room:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input type="number" placeholder="Capacity" value={f.capacity} onChange={e=>setF({...f, capacity:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={f.speakerId} onChange={e=>setF({...f, speakerId:e.target.value})} className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm md:col-span-2">
              <option value="">- No speaker -</option>
              {speakers.map((sp:any) => <option key={sp.id} value={sp.id}>{sp.fullName} ({sp.eventTitle})</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={create} disabled={saving} className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create
            </button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Event</th><th className="px-4 py-3">Title</th><th className="px-4 py-3">Start</th><th className="px-4 py-3">Room</th><th className="px-4 py-3">Speaker</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-rose-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No sessions yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 text-xs">{r.eventTitle}</td>
                <td className="px-4 py-3 font-bold">{r.title}</td>
                <td className="px-4 py-3 text-xs">{new Date(r.startTime).toLocaleString('en-GB')}</td>
                <td className="px-4 py-3 text-xs">{r.room || '-'}</td>
                <td className="px-4 py-3 text-xs">{r.speakerName || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}