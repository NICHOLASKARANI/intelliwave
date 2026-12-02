'use client'
import { useEffect, useState } from 'react'
import { FileText, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SpecsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/plm/specifications'); const j = await r.json(); setRows(j.specifications || []) }
    catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><FileText className="w-5 h-5 text-violet-500" /> Specifications</h2>
          <p className="text-sm text-neutral-500 mt-1">Product specifications and test tolerances</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500">
            <th className="px-4 py-3">Item</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Target</th><th className="px-4 py-3">Range</th><th className="px-4 py-3">Mandatory</th>
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-violet-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No specifications yet</td></tr>}
            {!loading && rows.map(r => (
              <tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="px-4 py-3 font-bold">{r.itemName}</td>
                <td className="px-4 py-3">{r.name}</td>
                <td className="px-4 py-3 text-xs">{r.targetValue || '-'} {r.unit || ''}</td>
                <td className="px-4 py-3 text-xs">{(r.minValue || '') + ' - ' + (r.maxValue || '')}</td>
                <td className="px-4 py-3">{r.isMandatory ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}