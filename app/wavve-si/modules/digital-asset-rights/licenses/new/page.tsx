'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewLicensePage() {
  const router = useRouter()
  const [assets, setAssets] = useState<any[]>([])
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [assetId, setAssetId] = useState(''); const [licenseeName, setLicenseeName] = useState('')
  const [licenseeEmail, setLicenseeEmail] = useState(''); const [licenseType, setLicenseType] = useState('STANDARD')
  const [feeKes, setFeeKes] = useState(''); const [paymentRef, setPaymentRef] = useState('')
  const [validTo, setValidTo] = useState(''); const [notes, setNotes] = useState('')

  useEffect(() => {
    authedFetch('/api/wavve-si/digital-assets/assets?limit=200').then(r => r.json()).then(j => setAssets(j.assets || [])).catch(() => {})
  }, [])

  async function save() {
    setError('')
    if (!assetId || !licenseeName.trim()) { setError('Asset and licensee name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/digital-assets/licenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ assetId, licenseeName: licenseeName.trim(), licenseeEmail: licenseeEmail.trim() || null, licenseType, feeKes: feeKes ? Number(feeKes) : null, paymentRef: paymentRef.trim() || null, validTo: validTo || null, notes: notes.trim() || null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      router.push('/wavve-si/modules/digital-asset-rights/licenses')
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/digital-asset-rights/licenses" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Issue License</h2><p className="text-sm text-neutral-500 mt-1">Grant usage rights to an asset</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Asset *</label>
          <select value={assetId} onChange={e => setAssetId(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select asset —</option>{assets.map(a => <option key={a.id} value={a.id}>{a.title} ({a.mediaType})</option>)}</select></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Licensee Name *</label><input value={licenseeName} onChange={e => setLicenseeName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Licensee Email</label><input value={licenseeEmail} onChange={e => setLicenseeEmail(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">License Type</label>
            <select value={licenseType} onChange={e => setLicenseType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>STANDARD</option><option>EXTENDED</option><option>EXCLUSIVE</option><option>EDITORIAL</option><option>INTERNAL</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Fee (KES)</label><input type="number" step="0.01" value={feeKes} onChange={e => setFeeKes(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">M-Pesa Reference</label><input value={paymentRef} onChange={e => setPaymentRef(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Valid To</label><input type="date" value={validTo} onChange={e => setValidTo(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Notes</label><textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Issue License</button>
          <Link href="/wavve-si/modules/digital-asset-rights/licenses" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}