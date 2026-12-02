'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewWebhookPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [name, setName] = useState(''); const [targetUrl, setTargetUrl] = useState('')
  const [secret, setSecret] = useState(''); const [eventsInput, setEventsInput] = useState('payment.paid,order.created')
  async function save() {
    setError(''); if (!name.trim() || !targetUrl.trim()) { setError('Name and target URL required'); return }
    setSaving(true)
    try {
      const events = eventsInput.split(',').map(e => e.trim()).filter(Boolean)
      const r = await authedFetch('/api/wavve-si/api-integration/webhooks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), targetUrl: targetUrl.trim(), secret: secret.trim() || null, events }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/api-enterprise-integration/webhooks')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/api-enterprise-integration/webhooks" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Webhook</h2><p className="text-sm text-neutral-500 mt-1">Subscribe to events</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Target URL *</label><input value={targetUrl} onChange={e => setTargetUrl(e.target.value)} placeholder="https://example.com/webhooks" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Signing Secret (optional)</label><input type="password" value={secret} onChange={e => setSecret(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Events (comma-separated)</label><input value={eventsInput} onChange={e => setEventsInput(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Webhook</button>
          <Link href="/wavve-si/modules/api-enterprise-integration/webhooks" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}