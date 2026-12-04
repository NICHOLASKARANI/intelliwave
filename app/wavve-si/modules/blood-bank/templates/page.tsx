'use client'
import { useEffect, useState } from 'react'
import { Layers, Loader2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function TemplatesPage() {
  const [tpls, setTpls] = useState<any[]>([]); const [loading, setLoading] = useState(true)
  useEffect(() => { authedFetch('/api/wavve-si/blood-bank/templates').then(r => r.json()).then(j => setTpls(j.templates || [])).catch(() => {}).finally(() => setLoading(false)) }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-purple-500" /> Component Templates</h2><p className="text-sm text-neutral-500 mt-1">Reference shelf-life</p></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-purple-500" /></div>}
        {tpls.map(t => (
          <div key={t.component} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="font-bold mb-1">{t.label}</div>
            <div className="text-xs text-neutral-500 mb-2">{t.description}</div>
            <div className="text-xs text-neutral-400">Shelf life: {t.shelfLifeDays} days</div>
          </div>
        ))}
      </div>
    </div>
  )
}