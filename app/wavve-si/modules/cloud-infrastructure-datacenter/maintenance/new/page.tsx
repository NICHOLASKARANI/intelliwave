'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewMaintenancePage() {
  const router = useRouter()
  const [nodes, setNodes] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [nodeId, setNodeId] = useState(''); const [title, setTitle] = useState(''); const [description, setDescription] = useState('')
  const [windowType, setWindowType] = useState('PATCH')
  const [scheduledStart, setScheduledStart] = useState(''); const [scheduledEnd, setScheduledEnd] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/cloud/nodes').then(r => r.json()).then(j => setNodes(j.nodes || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!title.trim() || !scheduledStart || !scheduledEnd) { setError('Title and dates required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/cloud/maintenance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId: nodeId || null, title: title.trim(), description: description.trim() || null, windowType, scheduledStart, scheduledEnd }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/cloud-infrastructure-datacenter/maintenance')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/maintenance" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Maintenance Window</h2><p className="text-sm text-neutral-500 mt-1">Schedule a maintenance</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Title *</label><input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Node (optional)</label>
          <select value={nodeId} onChange={e => setNodeId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Any —</option>{nodes.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}</select></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Type</label>
          <select value={windowType} onChange={e => setWindowType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>PATCH</option><option>UPGRADE</option><option>MIGRATION</option><option>INSPECTION</option></select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Start *</label><input type="datetime-local" value={scheduledStart} onChange={e => setScheduledStart(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">End *</label><input type="datetime-local" value={scheduledEnd} onChange={e => setScheduledEnd(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Schedule</button>
          <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/maintenance" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}