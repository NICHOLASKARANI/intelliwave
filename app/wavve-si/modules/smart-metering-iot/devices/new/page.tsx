'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function NewDevicePage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false); const [error, setError] = useState('')
  const [name, setName] = useState(''); const [serialNumber, setSerialNumber] = useState('')
  const [deviceType, setDeviceType] = useState('METER'); const [protocol, setProtocol] = useState('HTTP')
  const [location, setLocation] = useState(''); const [meterNumber, setMeterNumber] = useState('')
  const [tariffKesPerKwh, setTariffKesPerKwh] = useState('')

  async function save() {
    setError('')
    if (!name.trim()) { setError('Name required'); return }
    setSaving(true)
    try {
      const r = await authedFetch('/api/wavve-si/smart-metering/devices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), serialNumber: serialNumber.trim() || null, deviceType, protocol, location: location.trim() || null, meterNumber: meterNumber.trim() || null, tariffKesPerKwh: tariffKesPerKwh ? Number(tariffKesPerKwh) : null }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      const j = await r.json(); router.push('/wavve-si/modules/smart-metering-iot/devices/' + j.device.id)
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/wavve-si/modules/smart-metering-iot/devices" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link>
        <div><h2 className="text-xl font-bold">Register Device</h2><p className="text-sm text-neutral-500 mt-1">Meter, sensor, or gateway</p></div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <F label="Name *"><input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Serial Number"><input value={serialNumber} onChange={e => setSerialNumber(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Device Type"><select value={deviceType} onChange={e => setDeviceType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>METER</option><option>SENSOR</option><option>GATEWAY</option><option>ACTUATOR</option></select></F>
          <F label="Protocol"><select value={protocol} onChange={e => setProtocol(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option>HTTP</option><option>MQTT</option><option>LORAWAN</option><option>GSM</option></select></F>
          <F label="Location"><input value={location} onChange={e => setLocation(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Meter Number (for M-Pesa linking)"><input value={meterNumber} onChange={e => setMeterNumber(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
          <F label="Tariff (KES per kWh or m³)"><input type="number" step="0.01" value={tariffKesPerKwh} onChange={e => setTariffKesPerKwh(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm" /></F>
        </div>
        <div className="flex gap-3 pt-4">
          <button onClick={save} disabled={saving} className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Register</button>
          <Link href="/wavve-si/modules/smart-metering-iot/devices" className="px-6 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Cancel</Link>
        </div>
      </div>
    </div>
  )
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-bold uppercase text-neutral-500 mb-1.5">{label}</label>{children}</div>
}