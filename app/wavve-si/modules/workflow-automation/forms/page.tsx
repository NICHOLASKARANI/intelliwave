'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileSpreadsheet, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function FormsListPage() {
  const router = useRouter()
  const [forms, setForms] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/workflow/forms'); const j = await r.json(); setForms(j.forms || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><FileSpreadsheet className="w-5 h-5 text-blue-500" /> Forms</h2><p className="text-sm text-neutral-500 mt-1">Reusable form definitions</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/workflow-automation/forms/new')} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Form</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <div className="col-span-full py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></div>}
        {!loading && forms.length === 0 && <div className="col-span-full py-12 text-center text-neutral-500">No forms yet</div>}
        {!loading && forms.map(f => {
          const fieldCount = (f.schema?.fields || []).length
          return (
            <div key={f.id} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
              <div className="font-bold mb-1">{f.name}</div>
              <div className="text-xs text-neutral-500 mb-3 line-clamp-2">{f.description || '—'}</div>
              <div className="text-xs text-neutral-400">{fieldCount} fields · {f.status}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}