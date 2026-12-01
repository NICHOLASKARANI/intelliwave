'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewAssetPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [title, setTitle] = useState(''); const [description, setDescription] = useState('')
  const [mediaType, setMediaType] = useState('IMAGE'); const [externalUrl, setExternalUrl] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState(''); const [tagsInput, setTagsInput] = useState('')

  async function save() {
    setError('')
    if (!title.trim() || !externalUrl.trim()) { setError('Title and external URL required'); return }
    setSaving(true)
    try {
      const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean)
      const r = await authedFetch('/api/wavve-si/digital-assets/assets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: title.trim(), description: description.trim() || null, mediaType, externalUrl: externalUrl.trim(), thumbnailUrl: thumbnailUrl.trim() || null, tags }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/digital-asset-rights/assets/' + j.asset.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/digital-asset-rights/assets" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Register Asset</h2><p className="text-sm text-neutral-500 mt-1">Reference an external media URL</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Title *</label><input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">External URL *</label><input value={externalUrl} onChange={e => setExternalUrl(e.target.value)} placeholder="https://cdn.example.com/asset.jpg" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Media Type</label>
            <select value={mediaType} onChange={e => setMediaType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">
              <option>IMAGE</option><option>VIDEO</option><option>AUDIO</option><option>DOCUMENT</option><option>ARCHIVE</option>
            </select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Thumbnail URL</label><input value={thumbnailUrl} onChange={e => setThumbnailUrl(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Tags (comma-separated)</label><input value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder="campaign, hero, 2025" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/digital-asset-rights/assets" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}