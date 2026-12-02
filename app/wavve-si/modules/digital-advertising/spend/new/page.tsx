'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewSpendPage() {
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [campaignId, setCampaignId] = useState(''); const [amountKes, setAmountKes] = useState('')
  const [impressions, setImpressions] = useState(''); const [clicks, setClicks] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/advertising/campaigns?status=ACTIVE').then(r => r.json()).then(j => setCampaigns(j.campaigns || [])).catch(() => {}) }, [])
  async function save() {
    setError(''); if (!campaignId || !amountKes) { setError('Campaign and amount required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/advertising/spend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ campaignId, amountKes: Number(amountKes), impressions: Number(impressions || 0), clicks: Number(clicks || 0) }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/digital-advertising/spend')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/digital-advertising/spend" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Log Spend</h2><p className="text-sm text-neutral-500 mt-1">Record ad spend</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Campaign *</label>
          <select value={campaignId} onChange={e => setCampaignId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select —</option>{campaigns.map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Amount KES *</label><input type="number" step="0.01" value={amountKes} onChange={e => setAmountKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Impressions</label><input type="number" value={impressions} onChange={e => setImpressions(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Clicks</label><input type="number" value={clicks} onChange={e => setClicks(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save</button>
          <Link href="/wavve-si/modules/digital-advertising/spend" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}