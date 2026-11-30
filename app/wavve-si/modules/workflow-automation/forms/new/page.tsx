'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle, Plus, Trash2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Field { key: string; label: string; type: string; required: boolean }
const TYPES = ['text', 'number', 'date', 'select', 'checkbox', 'textarea', 'email', 'phone']

export default function NewFormPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [name, setName] = useState(''); const [description, setDescription] = useState('')
  const [fields, setFields] = useState<Field[]>([{ key: 'field_1', label: 'Field 1', type: 'text', required: false }])

  function add() { setFields([...fields, { key: 'field_' + (fields.length + 1), label: 'Field ' + (fields.length + 1), type: 'text', required: false }]) }
  function remove(i: number) { setFields(fields.filter((_, idx) => idx !== i)) }
  function upd(i: number, f: keyof Field, v: any) { const n = [...fields]; (n[i] as any)[f] = v; setFields(n) }

  async function save() {
    setError('')
    if (!name.trim()) { setError('Form name required'); return }
    if (fields.length === 0) { setError('At least one field required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/workflow/forms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), description: description.trim() || null, schema: { fields } }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/workflow-automation/forms')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/workflow-automation/forms" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Form</h2><p className="text-sm text-neutral-500 mt-1">Define reusable fields</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div>
          <div className="flex items-center justify-between mb-3"><h3 className="text-sm font-bold">Fields *</h3><button onClick={add} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> Add Field</button></div>
          {fields.map((f, i) => (
            <div key={i} className="flex items-center gap-2 mb-2 p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/30">
              <input value={f.key} onChange={e => upd(i, 'key', e.target.value)} placeholder="key" className="w-32 px-2 py-1.5 rounded text-xs bg-white dark:bg-neutral-900 font-mono" />
              <input value={f.label} onChange={e => upd(i, 'label', e.target.value)} placeholder="Label" className="flex-1 px-2 py-1.5 rounded text-sm bg-white dark:bg-neutral-900" />
              <select value={f.type} onChange={e => upd(i, 'type', e.target.value)} className="px-2 py-1.5 rounded text-xs bg-white dark:bg-neutral-900">{TYPES.map(t => <option key={t}>{t}</option>)}</select>
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={f.required} onChange={e => upd(i, 'required', e.target.checked)} /> Req</label>
              <button onClick={() => remove(i)} className="p-1 text-red-400"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Form</button>
          <Link href="/wavve-si/modules/workflow-automation/forms" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}