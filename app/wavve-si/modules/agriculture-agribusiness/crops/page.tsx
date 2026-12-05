'use client'
import { useEffect, useState } from 'react'
import { Leaf, Loader2, RefreshCw, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'
const CATCOLOR: Record<string, string> = { CEREAL: 'bg-amber-900/20 text-amber-400', LEGUME: 'bg-emerald-900/20 text-emerald-400', VEGETABLE: 'bg-green-900/20 text-green-400', FRUIT: 'bg-pink-900/20 text-pink-400', CASH_CROP: 'bg-purple-900/20 text-purple-400', FODDER: 'bg-lime-900/20 text-lime-400', TREE: 'bg-sky-900/20 text-sky-400' }
export default function CropsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [category, setCategory] = useState('CEREAL')
  const [growthDays, setGrowthDays] = useState(0)
  const [unit, setUnit] = useState('kg')
  const [posting, setPosting] = useState(false)
  async function load() { setLoading(true); try { const j = await authedFetch('/api/wavve-si/agri/crops').then(r => r.json()); setRows(j.crops || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])
  async function create() {
    if (!name.trim() || !code.trim()) return
    setPosting(true)
    try {
      const r = await authedFetch('/api/wavve-si/agri/crops', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), code: code.trim(), category, growthDays: growthDays || null, unit }) })
      if (r.ok) { setShowForm(false); setName(''); setCode(''); setGrowthDays(0); await load() }
    } finally { setPosting(false) }
  }
  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><Leaf className="w-5 h-5 text-lime-500" /> Crops</h2><p className="text-sm text-neutral-500 mt-1">Crop master catalogue</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New</button>
      </div>
      {showForm && (
        <div className="rounded-2xl border border-lime-800/40 bg-lime-900/10 p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-2">
            <input placeholder="Crop name" value={name} onChange={e => setName(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Code" value={code} onChange={e => setCode(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <select value={category} onChange={e => setCategory(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm">{['CEREAL','LEGUME','VEGETABLE','FRUIT','CASH_CROP','FODDER','TREE'].map(c => <option key={c}>{c}</option>)}</select>
            <input type="number" placeholder="Growth days" value={growthDays} onChange={e => setGrowthDays(parseInt(e.target.value)||0)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
            <input placeholder="Unit (kg)" value={unit} onChange={e => setUnit(e.target.value)} className="px-3 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm" />
          </div>
          <button onClick={create} disabled={posting || !name || !code} className="px-4 py-2 rounded-lg bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold disabled:opacity-50">{posting ? 'Creating…' : 'Create Crop'}</button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <div className="col-span-full py-8 text-center"><Loader2 className="w-6 h-6 animate-spin inline-block text-lime-500" /></div>}
        {!loading && rows.length === 0 && <div className="col-span-full py-8 text-center text-neutral-500">No crops</div>}
        {!loading && rows.map(c => (<div key={c.id} className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"><div className="flex items-center justify-between mb-2"><span className={'text-xs px-2 py-0.5 rounded font-bold ' + (CATCOLOR[c.category] || '')}>{c.category}</span><span className="text-xs font-mono text-neutral-500">{c.code}</span></div><div className="font-bold">{c.name}</div>{c.variety && <div className="text-xs text-neutral-500">{c.variety}</div>}{c.growthDays && <div className="text-xs text-neutral-400 mt-1">{c.growthDays} days · {c.unit}</div>}</div>))}
      </div>
    </div>
  )
}