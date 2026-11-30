'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Step { stepType: string; name: string; approverRole: string; config: any }

const STEP_TYPES = ['FORM', 'APPROVAL', 'NOTIFICATION', 'CONDITION', 'WEBHOOK']

export default function NewWorkflowPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('GENERAL')
  const [triggerType, setTriggerType] = useState('MANUAL')
  const [steps, setSteps] = useState<Step[]>([{ stepType: 'APPROVAL', name: 'Approval', approverRole: 'MANAGER', config: {} }])

  function addStep() { setSteps([...steps, { stepType: 'APPROVAL', name: 'Approval ' + (steps.length + 1), approverRole: 'MANAGER', config: {} }]) }
  function removeStep(i: number) { setSteps(steps.filter((_, idx) => idx !== i)) }
  function moveUp(i: number) { if (i === 0) return; const n = [...steps]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setSteps(n) }
  function moveDown(i: number) { if (i === steps.length - 1) return; const n = [...steps]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setSteps(n) }
  function updateStep(i: number, field: keyof Step, value: any) { const n = [...steps]; (n[i] as any)[field] = value; setSteps(n) }

  async function save() {
    setError('')
    if (!name.trim()) { setError('Workflow name required'); return }
    if (steps.length === 0) { setError('At least one step required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/workflow/definitions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || null, category, triggerType, steps }),
      })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await res.json()
      router.push('/wavve-si/modules/workflow-automation/workflows/' + j.workflow.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/workflow-automation/workflows" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Workflow</h2><p className="text-sm text-neutral-500 mt-1">Design a new approval workflow</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Category</label><select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option>GENERAL</option><option>HR</option><option>FINANCE</option><option>PROCUREMENT</option><option>OPERATIONS</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Trigger</label><select value={triggerType} onChange={e => setTriggerType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm"><option>MANUAL</option><option>EVENT</option><option>SCHEDULE</option></select></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold">Steps *</h3>
            <button onClick={addStep} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> Add Step</button>
          </div>
          {steps.map((st, i) => (
            <div key={i} className="p-3 mb-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/30">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-neutral-500 w-8">#{i + 1}</span>
                <input value={st.name} onChange={e => updateStep(i, 'name', e.target.value)} className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 text-sm" />
                <select value={st.stepType} onChange={e => updateStep(i, 'stepType', e.target.value)} className="px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 text-sm">
                  {STEP_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
                <button onClick={() => moveUp(i)} disabled={i === 0} className="p-1.5 rounded disabled:opacity-30"><ArrowUp className="w-4 h-4" /></button>
                <button onClick={() => moveDown(i)} disabled={i === steps.length - 1} className="p-1.5 rounded disabled:opacity-30"><ArrowDown className="w-4 h-4" /></button>
                <button onClick={() => removeStep(i)} className="p-1.5 text-red-400 hover:bg-red-900/20 rounded"><Trash2 className="w-4 h-4" /></button>
              </div>
              {st.stepType === 'APPROVAL' && (
                <input placeholder="Approver role (e.g., MANAGER, FINANCE)" value={st.approverRole} onChange={e => updateStep(i, 'approverRole', e.target.value)} className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 text-sm" />
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Workflow
          </button>
          <Link href="/wavve-si/modules/workflow-automation/workflows" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}