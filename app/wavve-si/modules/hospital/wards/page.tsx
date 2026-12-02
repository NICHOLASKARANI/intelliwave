'use client'
import { useEffect, useState } from 'react'
import { BedDouble, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function WardsPage() {
  const [wards, setWards] = useState<any[]>([])
  const [beds, setBeds] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewWard, setShowNewWard] = useState(false)
  const [showNewBed, setShowNewBed] = useState(false)
  const [newWard, setNewWard] = useState({ wardName: '', wardType: 'GENERAL', floor: '', capacity: 0 })
  const [newBed, setNewBed] = useState({ wardId: '', bedNumber: '', bedType: 'STANDARD', dailyRate: '' })
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const [w, b] = await Promise.all([
        authedFetch('/api/wavve-si/hospital/wards').then(r => r.json()),
        authedFetch('/api/wavve-si/hospital/beds').then(r => r.json()),
      ])
      setWards(w.wards || []); setBeds(b.beds || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  async function createWard() {
    if (!newWard.wardName) return
    setSaving(true)
    try { await authedFetch('/api/wavve-si/hospital/wards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newWard) }); setNewWard({ wardName: '', wardType: 'GENERAL', floor: '', capacity: 0 }); setShowNewWard(false); await load() } catch {} finally { setSaving(false) }
  }

  async function createBed() {
    if (!newBed.wardId || !newBed.bedNumber) return
    setSaving(true)
    try { await authedFetch('/api/wavve-si/hospital/beds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({...newBed, dailyRate: newBed.dailyRate ? parseFloat(newBed.dailyRate) : null}) }); setNewBed({ wardId: '', bedNumber: '', bedType: 'STANDARD', dailyRate: '' }); setShowNewBed(false); await load() } catch {} finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><BedDouble className="w-5 h-5 text-emerald-500" /> Wards & Beds</h2><p className="text-sm text-neutral-500 mt-1">Ward and bed management</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowNewWard(true)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ward</button>
        <button onClick={() => setShowNewBed(true)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Bed</button>
      </div>

      {showNewWard && <div className="mb-4 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-900/10">
        <p className="text-sm font-bold mb-2">New Ward</p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <input placeholder="Ward Name *" value={newWard.wardName} onChange={e => setNewWard({...newWard, wardName: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <select value={newWard.wardType} onChange={e => setNewWard({...newWard, wardType: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm">{['GENERAL','ICU','MATERNITY','PEDIATRIC','SURGICAL'].map(t => <option key={t}>{t}</option>)}</select>
          <input placeholder="Floor" value={newWard.floor} onChange={e => setNewWard({...newWard, floor: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <button onClick={createWard} disabled={saving} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-bold disabled:opacity-50">Create Ward</button>
        </div>
      </div>}

      {showNewBed && <div className="mb-4 p-4 rounded-xl border border-blue-200 dark:border-blue-800/40 bg-blue-50 dark:bg-blue-900/10">
        <p className="text-sm font-bold mb-2">New Bed</p>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <select value={newBed.wardId} onChange={e => setNewBed({...newBed, wardId: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm"><option value="">Ward...</option>{wards.map((w: any) => <option key={w.id} value={w.id}>{w.wardName}</option>)}</select>
          <input placeholder="Bed #" value={newBed.bedNumber} onChange={e => setNewBed({...newBed, bedNumber: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <select value={newBed.bedType} onChange={e => setNewBed({...newBed, bedType: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm">{['STANDARD','ICU','PRIVATE','SEMI_PRIVATE'].map(t => <option key={t}>{t}</option>)}</select>
          <input placeholder="Daily rate" value={newBed.dailyRate} onChange={e => setNewBed({...newBed, dailyRate: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <button onClick={createBed} disabled={saving} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold disabled:opacity-50">Create Bed</button>
        </div>
      </div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-sm font-bold mb-3">Wards ({wards.length})</h3>
          {loading ? <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin inline-block text-emerald-500" /></div> : wards.length === 0 ? <p className="text-xs text-neutral-500 p-4">No wards yet</p> : (
            <div className="space-y-2">{wards.map((w: any) => (
              <div key={w.id} className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                <div className="flex items-center justify-between"><p className="font-bold text-sm">{w.wardName}</p><span className="text-xs text-neutral-500">{w.wardType}</span></div>
                <p className="text-xs text-neutral-500 mt-1">{w.bedCount} beds · {w.occupiedBeds} occupied</p>
              </div>
            ))}</div>
          )}
        </div>
        <div>
          <h3 className="text-sm font-bold mb-3">Beds ({beds.length})</h3>
          {loading ? <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></div> : beds.length === 0 ? <p className="text-xs text-neutral-500 p-4">No beds yet</p> : (
            <div className="space-y-1 max-h-96 overflow-y-auto">{beds.map((b: any) => (
              <div key={b.id} className="flex items-center justify-between p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                <div><p className="font-bold text-xs">{b.wardName} · {b.bedNumber}</p><p className="text-[10px] text-neutral-500">{b.bedType}</p></div>
                <span className={'px-2 py-0.5 rounded text-[10px] font-bold ' + (b.status === 'AVAILABLE' ? 'bg-green-900/20 text-green-400' : 'bg-amber-900/20 text-amber-400')}>{b.status}</span>
              </div>
            ))}</div>
          )}
        </div>
      </div>
    </div>
  )
}