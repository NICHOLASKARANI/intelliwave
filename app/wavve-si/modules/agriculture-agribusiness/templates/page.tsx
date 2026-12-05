'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Layers, Loader2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function TemplatesPage() {
  const router = useRouter()
  const [tpls, setTpls] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { authedFetch('/api/wavve-si/agri/templates').then(r => r.json()).then(j => setTpls(j.templates || [])).catch(() => {}).finally(() => setLoading(false)) }, [])
  return (
    <div>
      <div className="flex items-center gap-3 mb-6"><div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-lime-500" /> Agriculture Templates</h2><p className="text-sm text-neutral-500 mt-1">Pre-configured farm types</p></div></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></div>}
        {tpls.map(t => (
          <div key={t.name} className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="font-bold mb-1">{t.name}</div>
            <div className="text-xs text-neutral-500 mb-3">{t.description}</div>
            {t.defaultCrop && <div className="text-xs text-neutral-400 mb-2">Crop: {t.defaultCrop.name} ({t.defaultCrop.category}, {t.defaultCrop.growthDays}d)</div>}
            {t.defaultLivestock && <div className="text-xs text-neutral-400 mb-2">Livestock: {t.defaultLivestock.species} ({t.defaultLivestock.breed}, {t.defaultLivestock.count})</div>}
            <button onClick={() => router.push('/wavve-si/modules/agriculture-agribusiness/farms/new')} className="w-full px-3 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-xs">Create Farm</button>
          </div>
        ))}
      </div>
    </div>
  )
}