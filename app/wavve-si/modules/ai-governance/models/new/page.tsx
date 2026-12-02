'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewModelPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [code, setCode] = useState(''); const [name, setName] = useState(''); const [description, setDescription] = useState('')
  const [modelType, setModelType] = useState('LLM'); const [provider, setProvider] = useState('INTERNAL')
  const [riskLevel, setRiskLevel] = useState('LOW'); const [owner, setOwner] = useState('')
  const [intendedUse, setIntendedUse] = useState(''); const [limitations, setLimitations] = useState('')
  async function save() {
    setError(''); if (!code.trim() || !name.trim()) { setError('Code and name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/ai-governance/models', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code.trim(), name: name.trim(), description: description.trim() || null, modelType, provider, riskLevel, owner: owner.trim() || null, intendedUse: intendedUse.trim() || null, limitations: limitations.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/ai-governance/models/' + j.model.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/ai-governance/models" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Register Model</h2><p className="text-sm text-neutral-500 mt-1">Add a model to inventory</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Code *</label><input value={code} onChange={e => setCode(e.target.value)} placeholder="GPT_REC" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Model Type</label>
            <select value={modelType} onChange={e => setModelType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>LLM</option><option>VISION</option><option>CLASSIFICATION</option><option>RECOMMENDATION</option><option>REGRESSION</option><option>OTHER</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Provider</label>
            <select value={provider} onChange={e => setProvider(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>INTERNAL</option><option>OPENAI</option><option>ANTHROPIC</option><option>GOOGLE</option><option>META</option><option>LOCAL</option><option>OTHER</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Risk Level</label>
            <select value={riskLevel} onChange={e => setRiskLevel(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Owner</label><input value={owner} onChange={e => setOwner(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Intended Use</label><textarea value={intendedUse} onChange={e => setIntendedUse(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Known Limitations</label><textarea value={limitations} onChange={e => setLimitations(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Model</button>
          <Link href="/wavve-si/modules/ai-governance/models" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}