'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewVoterPage() {
  const router = useRouter()
  const [elections, setElections] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [f, setF] = useState({ electionId: '', firstName: '', lastName: '', idNumber: '', phone: '', email: '', pollingStation: '' })
  useEffect(() => { authedFetch('/api/wavve-si/voting/elections').then(r => r.json()).then(j => setElections(j.elections || [])).catch(() => {}) }, [])
  async function save() {
    setError('')
    if (!f.electionId || !f.firstName.trim() || !f.lastName.trim()) { setError('Election, first name, last name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/voting/voters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ electionId: f.electionId, firstName: f.firstName.trim(), lastName: f.lastName.trim(), idNumber: f.idNumber.trim() || null, phone: f.phone.trim() || null, email: f.email.trim() || null, pollingStation: f.pollingStation.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/voting-elections/voters')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/voting-elections/voters" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div><h2 className="text-xl font-bold">Register Voter</h2><p className="text-sm text-neutral-500 mt-1">Add voter to roll</p></div></div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <F label="Election *"><select value={f.electionId} onChange={e => setF({...f, electionId: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{elections.map(e => <option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}</select></F>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="First Name *"><input value={f.firstName} onChange={e => setF({...f, firstName: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Last Name *"><input value={f.lastName} onChange={e => setF({...f, lastName: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="ID Number"><input value={f.idNumber} onChange={e => setF({...f, idNumber: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Phone"><input value={f.phone} onChange={e => setF({...f, phone: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Email"><input type="email" value={f.email} onChange={e => setF({...f, email: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Polling Station"><input value={f.pollingStation} onChange={e => setF({...f, pollingStation: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <div className="flex gap-3 pt-4"><button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Register</button><Link href="/wavve-si/modules/voting-elections/voters" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link></div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}