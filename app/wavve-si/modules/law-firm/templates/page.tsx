'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Layers, Loader2, Copy } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function TemplatesPage() {
  const router = useRouter()
  const [tpls, setTpls] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  useEffect(() => { authedFetch('/api/wavve-si/law/templates').then(r => r.json()).then(j => setTpls(j.templates || [])).catch(() => {}).finally(() => setLoading(false)) }, [])
  async function useTemplate(t: any) {
    setBusy(t.name)
    try { router.push('/wavve-si/modules/law-firm/matters/new') } finally { setBusy('') }
  }
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-slate-400" /> Matter Templates</h2><p className="text-sm text-neutral-500 mt-1">Pre-configured matter types</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-slate-400" /></div>}
        {tpls.map(t => (
          <div key={t.name} className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="font-bold mb-1">{t.name}</div>
            <div className="text-xs text-neutral-500 mb-3">{t.description}</div>
            <div className="text-xs text-neutral-400 mb-3">{t.matterType} · {t.feeStructure} · {(t.defaultTasks || []).length} default tasks</div>
            <ul className="text-xs text-neutral-400 mb-3 space-y-0.5">
              {(t.defaultTasks || []).slice(0, 4).map((task: string, idx: number) => <li key={idx}>• {task}</li>)}
            </ul>
            <button onClick={() => useTemplate(t)} disabled={busy === t.name} className="w-full px-3 py-2 rounded-xl bg-slate-600 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50">{busy === t.name ? <Loader2 className="w-3 h-3 animate-spin" /> : <Copy className="w-3 h-3" />} Create Matter from Template</button>
          </div>
        ))}
      </div>
    </div>
  )
}