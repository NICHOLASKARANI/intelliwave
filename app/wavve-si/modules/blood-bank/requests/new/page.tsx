'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewRequestPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [patientName, setPatientName] = useState(''); const [hospital, setHospital] = useState(''); const [ward, setWard] = useState('')
  const [requestingDoctor, setRequestingDoctor] = useState(''); const [bloodType, setBloodType] = useState('O+')
  const [component, setComponent] = useState('WHOLE'); const [unitsRequested, setUnitsRequested] = useState('1')
  const [urgency, setUrgency] = useState('ROUTINE'); const [shaNumber, setShaNumber] = useState(''); const [notes, setNotes] = useState('')
  async function save() {
    setError(''); if (!patientName.trim() || !bloodType) { setError('Patient name and blood type required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/blood-bank/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ patientName: patientName.trim(), hospital: hospital.trim() || null, ward: ward.trim() || null, requestingDoctor: requestingDoctor.trim() || null, bloodType, component, unitsRequested: Number(unitsRequested) || 1, urgency, shaNumber: shaNumber.trim() || null, notes: notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/blood-bank/requests')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/blood-bank/requests" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Blood Request</h2><p className="text-sm text-neutral-500 mt-1">Request blood for a patient</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Patient Name *</label><input value={patientName} onChange={e => setPatientName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Hospital</label><input value={hospital} onChange={e => setHospital(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Ward</label><input value={ward} onChange={e => setWard(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Requesting Doctor</label><input value={requestingDoctor} onChange={e => setRequestingDoctor(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Blood Type *</label>
            <select value={bloodType} onChange={e => setBloodType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Component</label>
            <select value={component} onChange={e => setComponent(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>WHOLE</option><option>PRBC</option><option>PLATELETS</option><option>PLASMA</option><option>CRYO</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Units</label><input type="number" value={unitsRequested} onChange={e => setUnitsRequested(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Urgency</label>
            <select value={urgency} onChange={e => setUrgency(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>ROUTINE</option><option>URGENT</option><option>EMERGENCY</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">SHA / NHIF</label><input value={shaNumber} onChange={e => setShaNumber(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Notes</label><textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Request</button>
          <Link href="/wavve-si/modules/blood-bank/requests" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}