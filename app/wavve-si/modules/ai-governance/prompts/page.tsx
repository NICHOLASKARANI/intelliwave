'use client'
import { useEffect, useState } from 'react'
import { MessageSquare, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function PromptsPage() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [flagged, setFlagged] = useState('')
  async function load() { setLoading(true); try { const r = await authedFetch('/api/wavve-si/ai-governance/prompts' + (flagged ? '?flagged=' + flagged : '')); const j = await r.json(); setRows(j.prompts || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [flagged])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><MessageSquare className="w-5 h-5 text-amber-500" /> Prompt Logs</h2><p className="text-sm text-neutral-500 mt-1">Model prompt audit trail</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'true', 'false'].map(s => <button key={s} onClick={() => setFlagged(s)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (flagged === s ? 'bg-amber-600 text-white border-amber-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{s === '' ? 'All' : s === 'true' ? 'Flagged' : 'Clean'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-4 py-3">Preview</th><th className="px-4 py-3">Tokens</th><th className="px-4 py-3">Cost KES</th><th className="px-4 py-3">Flagged</th><th className="px-4 py-3">When</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-amber-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No prompt logs yet</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 text-xs max-w-md truncate">{r.promptPreview}</td><td className="px-4 py-3 font-mono text-xs">{r.tokensIn}/{r.tokensOut}</td><td className="px-4 py-3 font-mono text-xs">{r.costKes ?? '—'}</td><td className="px-4 py-3">{r.flagged ? <span className="text-red-400 text-xs">Flagged</span> : <span className="text-neutral-500 text-xs">—</span>}</td><td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.createdAt).toLocaleString('en-GB')}</td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}