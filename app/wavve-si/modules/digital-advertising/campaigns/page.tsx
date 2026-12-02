'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Target, Plus, Loader2, RefreshCw, AlertCircle, Search } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

const SC: Record<string, string> = { DRAFT: 'bg-neutral-800/40 text-neutral-400', ACTIVE: 'bg-emerald-900/20 text-emerald-400', PAUSED: 'bg-amber-900/20 text-amber-400', COMPLETED: 'bg-blue-900/20 text-blue-400', ARCHIVED: 'bg-neutral-800/40 text-neutral-400' }
const CHANNELS = ['', 'FACEBOOK', 'INSTAGRAM', 'GOOGLE', 'TIKTOK', 'RADIO', 'BILLBOARD', 'SMS', 'MULTI']

export default function CampaignsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [status, setStatus] = useState(''); const [channel, setChannel] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      if (channel) params.set('channel', channel)
      const r = await authedFetch('/api/wavve-si/advertising/campaigns?' + params)
      if (!r.ok) throw new Error('Failed')
      const j = await r.json(); setRows(j.campaigns || [])
    } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status, channel])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Target className="w-5 h-5 text-pink-500" /> Campaigns</h2><p className="text-sm text-neutral-500 mt-1">Multi-channel ad campaigns</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/digital-advertising/campaigns/new')} className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="w-full md:w-48">
          <select value={channel} onChange={e => setChannel(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">
            {CHANNELS.map(c => <option key={c} value={c}>{c || 'All channels'}</option>)}
          </select>
        </div>
        {['', 'DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED'].map(s => <button key={s} onClick={() => setStatus(s)} className={'px-3 py-2 rounded-lg text-xs font-bold border ' + (status === s ? 'bg-pink-600 text-white border-pink-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s || 'All'}</button>)}
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Channel</th><th className="px-4 py-3">Budget KES</th><th className="px-4 py-3">Spent</th><th className="px-4 py-3">Conv</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-pink-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-neutral-500">No campaigns yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} onClick={() => router.push('/wavve-si/modules/digital-advertising/campaigns/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                <td className="px-4 py-3 font-mono text-xs text-pink-400">{r.code}</td>
                <td className="px-4 py-3 font-bold">{r.name}</td>
                <td className="px-4 py-3 text-neutral-500">{r.channel}</td>
                <td className="px-4 py-3 font-mono">{Number(r.budgetKes).toLocaleString()}</td>
                <td className="px-4 py-3 font-mono">{Number(r.spentKes).toLocaleString()}</td>
                <td className="px-4 py-3 font-mono">{r.conversions}</td>
                <td className="px-4 py-3"><span className={'px-2 py-1 rounded-md text-xs font-bold ' + (SC[r.status] || '')}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}