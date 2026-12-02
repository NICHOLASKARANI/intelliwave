'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, AlertCircle, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function CampaignDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [data, setData] = useState<any>({ campaign: null, groups: [], creatives: [], spends: [], conversions: [], placements: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [spendAmt, setSpendAmt] = useState(''); const [spendImpr, setSpendImpr] = useState(''); const [spendClicks, setSpendClicks] = useState('')
  const [busy, setBusy] = useState(false)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/advertising/campaigns/' + params.id); if (!r.ok) throw new Error('Not found'); setData(await r.json()) }
    catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  async function logSpend() {
    if (!spendAmt) return; setBusy(true)
    try {
      const r = await authedFetch('/api/wavve-si/advertising/spend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ campaignId: params.id, amountKes: Number(spendAmt), impressions: Number(spendImpr || 0), clicks: Number(spendClicks || 0) }) })
      if (!r.ok) throw new Error('Failed'); setSpendAmt(''); setSpendImpr(''); setSpendClicks(''); await load()
    } catch (e: any) { setError(e.message) } finally { setBusy(false) }
  }
  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-pink-500" /></div>
  if (!data.campaign) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>
  const totalSpent = data.spends.reduce((s: number, x: any) => s + Number(x.amountKes || 0), 0)
  const totalConv = data.conversions.length
  const cpa = totalConv > 0 ? Math.round(totalSpent / totalConv) : 0
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/digital-advertising/campaigns" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.campaign.name}</h2><p className="text-sm text-neutral-500 font-mono">{data.campaign.code} · {data.campaign.channel} · {data.campaign.status}</p></div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Budget KES</div><div className="text-lg font-mono font-bold">{Number(data.campaign.budgetKes).toLocaleString()}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Spent KES</div><div className="text-lg font-mono font-bold text-amber-400">{Math.round(totalSpent).toLocaleString()}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">Conversions</div><div className="text-lg font-mono font-bold text-emerald-400">{totalConv}</div></div>
        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"><div className="text-xs text-neutral-500 mb-1">CPA KES</div><div className="text-lg font-mono font-bold text-teal-400">{cpa.toLocaleString()}</div></div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <h3 className="text-sm font-bold mb-3">Log Spend</h3>
        <div className="flex gap-2 flex-wrap">
          <input type="number" step="0.01" value={spendAmt} onChange={e => setSpendAmt(e.target.value)} placeholder="Amount KES *" className="flex-1 min-w-[100px] px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <input type="number" value={spendImpr} onChange={e => setSpendImpr(e.target.value)} placeholder="Impressions" className="w-28 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <input type="number" value={spendClicks} onChange={e => setSpendClicks(e.target.value)} placeholder="Clicks" className="w-24 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          <button onClick={logSpend} disabled={busy || !spendAmt} className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"><Plus className="w-3 h-3" /> Add</button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Recent Spend ({data.spends.length})</h3>
          {data.spends.length === 0 ? <div className="text-sm text-neutral-500 py-2">No spend entries</div> : (
            <table className="w-full text-sm">
              <thead className="text-xs text-neutral-500"><tr><th className="text-left py-1">Date</th><th className="text-left py-1">KES</th><th className="text-left py-1">Impr</th><th className="text-left py-1">Clicks</th></tr></thead>
              <tbody>{data.spends.slice(0, 10).map((s: any) => (<tr key={s.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="py-1 text-xs">{new Date(s.spendDate).toLocaleDateString('en-GB')}</td><td className="py-1 font-mono">{Number(s.amountKes).toLocaleString()}</td><td className="py-1 font-mono text-xs">{s.impressions}</td><td className="py-1 font-mono text-xs">{s.clicks}</td></tr>))}</tbody>
            </table>
          )}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Recent Conversions ({data.conversions.length})</h3>
          {data.conversions.length === 0 ? <div className="text-sm text-neutral-500 py-2">No conversions</div> : (
            <table className="w-full text-sm">
              <thead className="text-xs text-neutral-500"><tr><th className="text-left py-1">Type</th><th className="text-left py-1">Value KES</th><th className="text-left py-1">Payment</th></tr></thead>
              <tbody>{data.conversions.slice(0, 10).map((c: any) => (<tr key={c.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="py-1 text-xs">{c.conversionType}</td><td className="py-1 font-mono">{c.valueKes ? Number(c.valueKes).toLocaleString() : '—'}</td><td className="py-1 text-xs text-neutral-500 font-mono">{c.paymentRef || '—'}</td></tr>))}</tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}