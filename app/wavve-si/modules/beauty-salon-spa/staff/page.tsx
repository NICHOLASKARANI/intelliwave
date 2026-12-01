'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Plus, Loader2, RefreshCw } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
export default function StaffPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState('')
  async function load() {
    setLoading(true)
    try { const url = '/api/wavve-si/salon/staff' + (role ? '?role=' + role : ''); const j = await authedFetch(url).then(r => r.json()); setRows(j.staff || []) } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [role])
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-pink-500" /> Staff</h2><p className="text-sm text-neutral-500 mt-1">Stylists and therapists</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => router.push('/wavve-si/modules/beauty-salon-spa/staff/new')} className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Add</button>
      </div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'STYLIST', 'THERAPIST', 'NAIL_TECH', 'MANAGER', 'RECEPTIONIST'].map(r => <button key={r} onClick={() => setRole(r)} className={'px-3 py-1.5 rounded-lg text-xs font-bold border ' + (role === r ? 'bg-pink-600 text-white border-pink-600' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700')}>{r || 'All'}</button>)}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase tracking-wider text-neutral-500"><th className="px-4 py-3">Name</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Commission</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-pink-500" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-500">No staff</td></tr>}
            {!loading && rows.map(r => (<tr key={r.id} onClick={() => router.push('/wavve-si/modules/beauty-salon-spa/staff/' + r.id)} className="border-t border-neutral-100 dark:border-neutral-800 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"><td className="px-4 py-3 font-bold">{r.name}</td><td className="px-4 py-3 text-xs">{r.role}</td><td className="px-4 py-3 text-xs text-neutral-500">{r.phone || r.email || '—'}</td><td className="px-4 py-3 font-mono">{Number(r.commissionPct).toFixed(0)}%</td><td className="px-4 py-3"><span className={'px-2 py-0.5 rounded text-xs ' + (r.isActive ? 'bg-green-900/20 text-green-400' : 'bg-neutral-800/40 text-neutral-400')}>{r.isActive ? 'Active' : 'Inactive'}</span></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  )
}