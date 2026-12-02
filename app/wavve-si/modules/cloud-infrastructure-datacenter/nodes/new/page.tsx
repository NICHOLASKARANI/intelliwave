'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function NewNodePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [code, setCode] = useState(''); const [name, setName] = useState(''); const [description, setDescription] = useState('')
  const [provider, setProvider] = useState('ON_PREM'); const [region, setRegion] = useState(''); const [instanceType, setInstanceType] = useState('')
  const [cpuCores, setCpuCores] = useState(''); const [memoryGb, setMemoryGb] = useState(''); const [diskGb, setDiskGb] = useState('')
  const [ipAddress, setIpAddress] = useState(''); const [costKesMonth, setCostKesMonth] = useState('')
  async function save() {
    setError(''); if (!code.trim() || !name.trim()) { setError('Code and name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/cloud/nodes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code.trim(), name: name.trim(), description: description.trim() || null, provider, region: region.trim() || null, instanceType: instanceType.trim() || null, cpuCores: cpuCores ? Number(cpuCores) : null, memoryGb: memoryGb ? Number(memoryGb) : null, diskGb: diskGb ? Number(diskGb) : null, ipAddress: ipAddress.trim() || null, costKesMonth: costKesMonth ? Number(costKesMonth) : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/cloud-infrastructure-datacenter/nodes/' + j.node.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/nodes" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">New Compute Node</h2><p className="text-sm text-neutral-500 mt-1">Register a server</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Code *</label><input value={code} onChange={e => setCode(e.target.value)} placeholder="NODE-001" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Name *</label><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Provider</label>
            <select value={provider} onChange={e => setProvider(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>ON_PREM</option><option>AWS</option><option>GCP</option><option>AZURE</option><option>OTHER</option></select></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Region</label><input value={region} onChange={e => setRegion(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Instance Type</label><input value={instanceType} onChange={e => setInstanceType(e.target.value)} placeholder="t3.medium" className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">IP Address</label><input value={ipAddress} onChange={e => setIpAddress(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-mono" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">CPU Cores</label><input type="number" value={cpuCores} onChange={e => setCpuCores(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Memory GB</label><input type="number" value={memoryGb} onChange={e => setMemoryGb(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Disk GB</label><input type="number" value={diskGb} onChange={e => setDiskGb(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
          <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Cost (KES/month)</label><input type="number" step="0.01" value={costKesMonth} onChange={e => setCostKesMonth(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">Description</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm resize-none" /></div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Create</button>
          <Link href="/wavve-si/modules/cloud-infrastructure-datacenter/nodes" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}