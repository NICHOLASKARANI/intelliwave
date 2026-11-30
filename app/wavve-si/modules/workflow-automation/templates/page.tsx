'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Layers, Loader2, RefreshCw, Copy } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function TemplatesPage() {
  const router = useRouter()
  const [system, setSystem] = useState<any[]>([]); const [custom, setCustom] = useState<any[]>([])
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState('')

  async function load() {
    setLoading(true)
    try { const r = await authedFetch('/api/wavve-si/workflow/templates'); const j = await r.json(); setSystem(j.systemTemplates || []); setCustom(j.customTemplates || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  async function useTemplate(tpl: any) {
    setBusy(tpl.name)
    try {
      const r = await authedFetch('/api/wavve-si/workflow/definitions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: tpl.name, description: tpl.description, category: tpl.category, triggerType: 'MANUAL', steps: tpl.definition?.steps || [] }),
      })
      if (!r.ok) throw new Error('Failed')
      const j = await r.json()
      router.push('/wavve-si/modules/workflow-automation/workflows/' + j.workflow.id)
    } catch { alert('Failed to create from template') } finally { setBusy('') }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-purple-500" /> Templates</h2><p className="text-sm text-neutral-500 mt-1">Start from a proven workflow</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>

      <h3 className="text-sm font-bold mb-3">System Templates</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-purple-500" /></div>}
        {!loading && system.map(t => (
          <div key={t.name} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="font-bold mb-1">{t.name}</div>
            <div className="text-xs text-neutral-500 mb-3 line-clamp-2">{t.description}</div>
            <div className="text-xs text-neutral-400 mb-3">{t.definition?.steps?.length || 0} steps · {t.category}</div>
            <button onClick={() => useTemplate(t)} disabled={busy === t.name} className="w-full px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50">
              {busy === t.name ? <Loader2 className="w-3 h-3 animate-spin" /> : <Copy className="w-3 h-3" />} Use Template
            </button>
          </div>
        ))}
      </div>

      {custom.length > 0 && (
        <>
          <h3 className="text-sm font-bold mb-3">Custom Templates</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {custom.map((t: any) => (
              <div key={t.id} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                <div className="font-bold mb-1">{t.name}</div>
                <div className="text-xs text-neutral-500 mb-3">{t.category}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}