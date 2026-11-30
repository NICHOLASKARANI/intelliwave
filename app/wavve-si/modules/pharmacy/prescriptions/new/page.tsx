'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Plus, Trash2, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

interface Item { productName: string; quantity: number; dosage: string; instructions: string; unitPrice: number; isControlled: boolean }

export default function NewPrescriptionPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [patientName, setPatientName] = useState('')
  const [patientPhone, setPatientPhone] = useState('')
  const [doctorName, setDoctorName] = useState('')
  const [doctorLicense, setDoctorLicense] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<Item[]>([{ productName: '', quantity: 1, dosage: '', instructions: '', unitPrice: 0, isControlled: false }])

  function addItem() { setItems([...items, { productName: '', quantity: 1, dosage: '', instructions: '', unitPrice: 0, isControlled: false }]) }
  function removeItem(i: number) { setItems(items.filter((_, idx) => idx !== i)) }
  function updateItem(i: number, field: keyof Item, value: any) {
    const next = [...items]; (next[i] as any)[field] = value; setItems(next)
  }

  async function save() {
    setError('')
    if (!patientName.trim()) { setError('Patient name required'); return }
    if (items.length === 0 || !items[0].productName.trim()) { setError('At least one medication required'); return }
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/pharmacy/prescriptions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: patientName.trim(), patientPhone: patientPhone.trim() || null,
          doctorName: doctorName.trim() || null, doctorLicense: doctorLicense.trim() || null,
          diagnosis: diagnosis.trim() || null, notes: notes.trim() || null,
          items: items.filter(it => it.productName.trim()).map(it => ({
            productId: 'manual-' + it.productName.slice(0, 8),
            productName: it.productName.trim(), quantity: Number(it.quantity),
            dosage: it.dosage.trim() || null, instructions: it.instructions.trim() || null,
            unitPrice: Number(it.unitPrice), isControlled: it.isControlled,
          })),
        }),
      })
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/pharmacy/prescriptions')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/pharmacy/prescriptions" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Prescription</h2><p className="text-sm text-neutral-500 mt-1">Record patient details and medications</p></div>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Patient Name *"><input value={patientName} onChange={e => setPatientName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Patient Phone"><input value={patientPhone} onChange={e => setPatientPhone(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Doctor Name"><input value={doctorName} onChange={e => setDoctorName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
          <Field label="Doctor License"><input value={doctorLicense} onChange={e => setDoctorLicense(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        </div>
        <Field label="Diagnosis"><input value={diagnosis} onChange={e => setDiagnosis(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm" /></Field>
        <Field label="Notes"><textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm resize-none" /></Field>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold">Medications *</h3>
            <button onClick={addItem} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-3 h-3" /> Add</button>
          </div>
          {items.map((it, i) => (
            <div key={i} className="p-3 mb-2 rounded-xl border border-neutral-200 dark:border-neutral-800">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
                <input placeholder="Medication name *" value={it.productName} onChange={e => updateItem(i, 'productName', e.target.value)} className="col-span-2 px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <input type="number" placeholder="Qty" value={it.quantity} onChange={e => updateItem(i, 'quantity', parseInt(e.target.value) || 0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <input type="number" step="0.01" placeholder="Unit price" value={it.unitPrice} onChange={e => updateItem(i, 'unitPrice', parseFloat(e.target.value) || 0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input placeholder="Dosage (e.g. 500mg)" value={it.dosage} onChange={e => updateItem(i, 'dosage', e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <input placeholder="Instructions" value={it.instructions} onChange={e => updateItem(i, 'instructions', e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={it.isControlled} onChange={e => updateItem(i, 'isControlled', e.target.checked)} /> Controlled</label>
                  <button onClick={() => removeItem(i)} className="ml-auto p-1.5 text-red-400 hover:bg-red-900/20 rounded"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create Prescription
          </button>
          <Link href="/wavve-si/modules/pharmacy/prescriptions" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">{label}</label>{children}</div>
}