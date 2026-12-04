'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewBeneficiaryPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [fullName, setFullName] = useState(''); const [nationalId, setNationalId] = useState('')
  const [phone, setPhone] = useState(''); const [gender, setGender] = useState('')
  const [county, setCounty] = useState(''); const [ward, setWard] = useState('')
  const [householdSize, setHouseholdSize] = useState(''); const [monthlyIncomeKes, setMonthlyIncomeKes] = useState('')
  const [shaNumber, setShaNumber] = useState(''); const [vulnerableGroup, setVulnerableGroup] = useState('')
  async function save() {
    setError(''); if (!fullName.trim()) { setError('Name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/social-welfare/beneficiaries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: fullName.trim(), nationalId: nationalId.trim() || null, phone: phone.trim() || null, gender: gender || null, county: county.trim() || null, ward: ward.trim() || null, householdSize: householdSize ? Number(householdSize) : null, monthlyIncomeKes: monthlyIncomeKes ? Number(monthlyIncomeKes) : null, shaNumber: shaNumber.trim() || null, vulnerableGroup: vulnerableGroup || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/social-welfare/beneficiaries')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/social-welfare/beneficiaries" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Register Beneficiary</h2><p className="text-sm text-neutral-500 mt-1">Add a person</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Full Name *</label><input value={fullName} onChange={e => setFullName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">National ID</label><input value={nationalId} onChange={e => setNationalId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Phone</label><input value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Gender</label>
            <select value={gender} onChange={e => setGender(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">—</option><option>MALE</option><option>FEMALE</option><option>OTHER</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">County</label><input value={county} onChange={e => setCounty(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Ward</label><input value={ward} onChange={e => setWard(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Household Size</label><input type="number" value={householdSize} onChange={e => setHouseholdSize(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Monthly Income KES</label><input type="number" value={monthlyIncomeKes} onChange={e => setMonthlyIncomeKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">SHA / NHIF Number</label><input value={shaNumber} onChange={e => setShaNumber(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Vulnerable Group</label>
            <select value={vulnerableGroup} onChange={e => setVulnerableGroup(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">—</option><option>ELDERLY</option><option>ORPHAN</option><option>DISABLED</option><option>SINGLE_PARENT</option><option>OTHER</option></select></div>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Register</button>
          <Link href="/wavve-si/modules/social-welfare/beneficiaries" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}