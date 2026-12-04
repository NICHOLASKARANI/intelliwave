'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, Plus, ClipboardList } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function ExamDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [students, setStudents] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [f, setF] = useState({ studentId: '', subjectName: '', marksObtained: '', totalMarks: '100', grade: '', remarks: '' })

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/school/exams/' + params.id); if (!res.ok) throw new Error('Not found'); setData(await res.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])
  useEffect(() => {
    authedFetch('/api/wavve-si/school/students').then(r => r.json()).then(d => setStudents(d.students || [])).catch(() => {})
    authedFetch('/api/wavve-si/school/subjects').then(r => r.json()).then(d => setSubjects(d.subjects || [])).catch(() => {})
  }, [])

  async function addResult() {
    if (!f.studentId || !f.subjectName) return
    setSaving(true)
    try {
      const res = await authedFetch('/api/wavve-si/school/exams/' + params.id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, marksObtained: f.marksObtained ? parseFloat(f.marksObtained) : null, totalMarks: f.totalMarks ? parseFloat(f.totalMarks) : null }) })
      if (res.ok) { setF({ studentId: '', subjectName: '', marksObtained: '', totalMarks: '100', grade: '', remarks: '' }); setShowForm(false); await load() }
    } catch {} finally { setSaving(false) }
  }

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-amber-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/school/exams" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const e = data.exam
  return (
    <div>
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/school/exams" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{e.examName}</h2><p className="text-sm text-neutral-500 mt-1">{e.className || 'All classes'} · {e.term || '—'} · {e.status}</p></div></div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-sm flex items-center gap-2"><ClipboardList className="w-4 h-4 text-amber-500" /> Results ({data.results.length})</h3><button onClick={() => setShowForm(true)} className="text-xs font-bold text-amber-400 flex items-center gap-1"><Plus className="w-3 h-3" /> Record Result</button></div>

        {showForm && <div className="mb-4 p-3 rounded-lg bg-amber-900/10 border border-amber-800/30">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
            <select value={f.studentId} onChange={e => setF({...f, studentId: e.target.value})} className="md:col-span-2 px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm"><option value="">Student...</option>{students.map((s: any) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</select>
            <select value={f.subjectName} onChange={e => setF({...f, subjectName: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm"><option value="">Subject...</option>{subjects.map((s: any) => <option key={s.id} value={s.subjectName}>{s.subjectName}</option>)}</select>
            <input placeholder="Marks" type="number" value={f.marksObtained} onChange={e => setF({...f, marksObtained: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
            <input placeholder="Grade" value={f.grade} onChange={e => setF({...f, grade: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
            <button onClick={addResult} disabled={saving} className="px-3 py-2 rounded-lg bg-amber-600 text-white text-sm font-bold disabled:opacity-50">Add</button>
          </div>
        </div>}

        {data.results.length === 0 ? <p className="text-xs text-neutral-500">No results yet</p> : (
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-neutral-500 border-b"><tr><th className="text-left py-2">Student</th><th className="text-left py-2">Subject</th><th className="text-left py-2">Marks</th><th className="text-left py-2">Grade</th></tr></thead>
            <tbody>{data.results.map((r: any) => <tr key={r.id} className="border-b border-neutral-100 dark:border-neutral-800/50"><td className="py-2">{r.studentName}</td><td className="py-2">{r.subjectName}</td><td className="py-2 font-mono">{r.marksObtained || '—'}/{r.totalMarks || '—'}</td><td className="py-2"><span className="px-2 py-0.5 rounded text-xs bg-amber-900/20 text-amber-400">{r.grade || '—'}</span></td></tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  )
}