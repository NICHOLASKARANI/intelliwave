'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function AssetDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>({ asset: null, versions: [], licenses: [], rights: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => {
    authedFetch('/api/wavve-si/digital-assets/assets/' + params.id)
      .then(r => { if (!r.ok) throw new Error('Not found'); return r.json() })
      .then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [params.id])

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-fuchsia-500" /></div>
  if (!data.asset) return <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div>

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/wavve-si/modules/digital-asset-rights/assets" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div className="flex-1"><h2 className="text-xl font-bold">{data.asset.title}</h2><p className="text-sm text-neutral-500">{data.asset.mediaType} · {data.asset.status}</p></div>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-4">
        <a href={data.asset.externalUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-fuchsia-400 hover:underline break-all font-mono">{data.asset.externalUrl}</a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Versions ({data.versions.length})</h3>
          {data.versions.length === 0 ? <div className="text-sm text-neutral-500 py-2">No versions</div> : data.versions.map((v: any) => (
            <div key={v.id} className="py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
              <span className="font-bold">{v.versionLabel}</span>
              <a href={v.externalUrl} target="_blank" rel="noopener noreferrer" className="text-fuchsia-400 truncate flex-1">{v.externalUrl}</a>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <h3 className="text-sm font-bold mb-3">Licenses ({data.licenses.length})</h3>
          {data.licenses.length === 0 ? <div className="text-sm text-neutral-500 py-2">No licenses</div> : data.licenses.slice(0, 5).map((l: any) => (
            <div key={l.id} className="py-1 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs">
              <span className="font-bold">{l.licenseeName}</span>
              <span className="ml-auto px-2 py-0.5 rounded bg-neutral-800/40">{l.status}</span>
              {l.feeKes && <span className="font-mono text-emerald-400">KES {l.feeKes}</span>}
            </div>
          ))}
        </div>
      </div>

      <h3 className="text-sm font-bold mb-3">Rights ({data.rights.length})</h3>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        {data.rights.length === 0 ? <div className="text-sm text-neutral-500 py-2">No rights registered</div> : data.rights.map((r: any) => (
          <div key={r.id} className="py-2 border-b last:border-0 border-neutral-100 dark:border-neutral-800 flex items-center gap-2">
            <span className="px-2 py-1 rounded text-xs font-bold bg-neutral-800/40">{r.rightType}</span>
            <span className="text-sm font-bold">{r.holder}</span>
            <span className="text-xs text-neutral-500">{r.territory || '—'}</span>
            <span className="ml-auto text-xs text-neutral-500">{r.expiresAt ? new Date(r.expiresAt).toLocaleDateString('en-GB') : 'No expiry'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}