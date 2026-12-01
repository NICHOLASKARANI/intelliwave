'use client'
import { useEffect, useState } from 'react'
import { CheckSquare, Loader2, RefreshCw, Plus, AlertCircle } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function AttendancePage() {
  const [rows, setRows] = useState<any[]>([])
  const [members, setMembers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [memberId, setMemberId] = useState('')
  const [method, setMethod] = useState('MANUAL')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const [a, m] = await Promise.all([
        authedFetch('/api/wavve-si/gym/attendance').then(r => r.json()),
        authedFetch('/api/wavve-si/gym/members?status=ACTIVE').then(r => r.json()),
      ])
      setRows(a.attendance || []); setMembers(m.members || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function checkIn() {
    setError('')
    if (!memberId) { setError('Select member'); return }
    setChecking(true)
    try {
      const r = await authedFetch('/api/wavve-si/gym/attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId, method }) })
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Failed') }
      setMemberId('')
      await load()
    } catch (e: any) { setError(e.message) } finally { setChecking(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><CheckSquare className="w-5 h-5 text-orange-500" /> Attendance</h2><p className="text-sm text-neutral-500 mt-1">Check-ins and visitor history</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 mb-6">
        <h3 className="text-sm font-bold mb-3">Quick Check-in</h3>
        <div className="flex gap-2 flex-wrap">
          <select value={memberId} onChange={e => setMemberId(e.target.value)} className="flex-1 min-w-[200px] px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"><option value="">— Select member —</option>{members.map(m => <option key={m.id} value={m.id}>{m.name} · {m.phone || m.email || '—'}</option>)}</select>
          <select value={method} onChange={e => setMethod(e.target.value)} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm">{['MANUAL','QR','CARD','FINGERPRINT'].map(m => <option key={m}>{m}</option>)}</select>
          <button onClick={checkIn} disabled={checking || !memberId} className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50">{checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Check In</button>
        </div>
        {error && <div className="mt-3 p-2 rounded-lg bg-red-900/20 border border-red-800/40 text-red-400 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Member</th><th className="px-4 py-3">Check-in</th><th className="px-4 py-3">Method</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={3} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-orange-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={3} className="px-4 py-12 text-center text-neutral-500">No check-ins yet</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} className="border-t border-neutral-100 dark:border-neutral-800"><td className="px-4 py-3 font-bold">{r.memberName}</td><td className="px-4 py-3 text-xs text-neutral-500">{new Date(r.checkInAt).toLocaleString('en-GB')}</td><td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-xs bg-neutral-800/40">{r.method}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}