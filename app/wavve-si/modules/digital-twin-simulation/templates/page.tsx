'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Layers, Loader2, Copy } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function TemplatesPage() {
  const router = useRouter()
  const [templates, setTemplates] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/digital-twin/templates').then(r => r.json()).then(j => setTemplates(j.templates || [])).catch(() => {}).finally(() => setLoading(false))
  }, [])
  async function useTemplate(t: any) {
    setBusy(t.name)
    try {
      const tr = await authedFetch('/api/wavve-si/digital-twin/twins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: t.name, description: t.description, assetType: t.assetType }) })
      if (!tr.ok) throw new Error('Twin create failed')
      const { twin } = await tr.json()
      for (const s of t.sensors || []) {
        await authedFetch('/api/wavve-si/digital-twin/twins/' + twin.id + '/sensors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) })
      }
      router.push('/wavve-si/modules/digital-twin-simulation/twins/' + twin.id)
    } catch { alert('Failed to create from template') } finally { setBusy('') }
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-purple-500" /> Templates</h2><p className="text-sm text-neutral-500 mt-1">Start from a pre-built twin</p></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-purple-500" /></div>}
        {templates.map(t => (
          <div key={t.name} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="font-bold mb-1">{t.name}</div>
            <div className="text-xs text-neutral-500 mb-3">{t.description}</div>
            <div className="text-xs text-neutral-400 mb-3">{(t.sensors || []).length} sensors · {t.assetType}</div>
            <button onClick={() => useTemplate(t)} disabled={busy === t.name} className="w-full px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50">
              {busy === t.name ? <Loader2 className="w-3 h-3 animate-spin" /> : <Copy className="w-3 h-3" />} Use Template
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}