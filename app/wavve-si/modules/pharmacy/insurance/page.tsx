'use client'
import { useEffect, useState } from 'react'
import { FileText, Loader2, RefreshCw, ShieldCheck } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function InsurancePage() {
  const [policies, setPolicies] = useState<any[]>([])
  const [claims, setClaims] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const [pRes, cRes] = await Promise.all([
        authedFetch('/api/wavve-si/pharmacy/insurance/policies').then(r => r.json()),
        authedFetch('/api/wavve-si/pharmacy/insurance/claims').then(r => r.json()),
      ])
      setPolicies(pRes.policies || []); setClaims(cRes.claims || [])
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1">
          <h2 className="text-xl font-bold flex items-center gap-2"><FileText className="w-5 h-5 text-purple-500" /> Insurance</h2>
          <p className="text-sm text-neutral-500 mt-1">Patient policies and claim tracking</p>
        </div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-purple-400" /> Policies ({policies.length})</h3>
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-3 py-2">Policy #</th><th className="px-3 py-2">Patient</th><th className="px-3 py-2">Status</th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={3} className="px-3 py-8 text-center"><Loader2 className="w-5 h-5 animate-spin inline-block text-purple-500" /></td></tr>}
                {!loading && policies.length === 0 && <tr><td colSpan={3} className="px-3 py-8 text-center text-neutral-500 text-xs">No policies yet</td></tr>}
                {!loading && policies.map(p => (
                  <tr key={p.id} className="border-t border-neutral-100 dark:border-neutral-800">
                    <td className="px-3 py-2 font-mono text-xs">{p.policyNumber}</td>
                    <td className="px-3 py-2">{p.patientName}</td>
                    <td className="px-3 py-2"><span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-900/20 text-purple-400">{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-purple-400" /> Claims ({claims.length})</h3>
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-800/50"><tr className="text-left text-xs uppercase text-neutral-500"><th className="px-3 py-2">Claim #</th><th className="px-3 py-2">Patient</th><th className="px-3 py-2">Status</th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={3} className="px-3 py-8 text-center"><Loader2 className="w-5 h-5 animate-spin inline-block text-purple-500" /></td></tr>}
                {!loading && claims.length === 0 && <tr><td colSpan={3} className="px-3 py-8 text-center text-neutral-500 text-xs">No claims yet</td></tr>}
                {!loading && claims.map(c => (
                  <tr key={c.id} className="border-t border-neutral-100 dark:border-neutral-800">
                    <td className="px-3 py-2 font-mono text-xs">{c.claimNumber}</td>
                    <td className="px-3 py-2">{c.patientName}</td>
                    <td className="px-3 py-2"><span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-900/20 text-purple-400">{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}