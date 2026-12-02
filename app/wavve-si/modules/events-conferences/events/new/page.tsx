'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewEventPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ title: '', description: '', type: 'CONFERENCE', venue: '', virtual: false, startDate: '', endDate: '', capacity: '' })
  async function save() {
    setError('')
    if (!f.title.trim() || !f.startDate || !f.endDate) { setError('Title, start date, end date required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/events', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, capacity: f.capacity ? Number(f.capacity) : null }) })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/events-conferences/events')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/events-conferences/events" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Event</h2><p className="text-sm text-neutral-500 mt-1">Plan a new event</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Title *"><input value={f.title} onChange={e=>setF({...f, title:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Type"><select value={f.type} onChange={e=>setF({...f, type:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm">
            <option value="CONFERENCE">Conference</option><option value="WORKSHOP">Workshop</option><option value="EXHIBITION">Exhibition</option><option value="SEMINAR">Seminar</option><option value="TRAINING">Training</option>
          </select></F>
          <F label="Capacity"><input type="number" value={f.capacity} onChange={e=>setF({...f, capacity:e.target.value})} placeholder="Optional" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          <F label="Start Date *"><input type="datetime-local" value={f.startDate} onChange={e=>setF({...f, startDate:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
          <F label="End Date *"><input type="datetime-local" value={f.endDate} onChange={e=>setF({...f, endDate:e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
        </div>
        <F label="Venue"><input value={f.venue} onChange={e=>setF({...f, venue:e.target.value})} placeholder="Physical location" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></F>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.virtual} onChange={e=>setF({...f, virtual: e.target.checked})} /> Virtual event</label>
        <F label="Description"><textarea value={f.description} onChange={e=>setF({...f, description:e.target.value})} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></F>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Event
          </button>
          <Link href="/wavve-si/modules/events-conferences/events" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}