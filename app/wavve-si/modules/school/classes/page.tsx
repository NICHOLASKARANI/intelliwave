'use client'
import { useEffect, useState } from 'react'
import { BookOpen, Plus, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function ClassesPage() {
  const [classes, setClasses] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showClassForm, setShowClassForm] = useState(false)
  const [showSubjectForm, setShowSubjectForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [cf, setCf] = useState({ className: '', classLevel: '', stream: '', classTeacherName: '', capacity: 0 })
  const [sf, setSf] = useState({ subjectName: '', subjectCode: '', department: '', classLevel: '' })

  async function load() {
    setLoading(true)
    try {
      const [c, s] = await Promise.all([
        authedFetch('/api/wavve-si/school/classes').then(r => r.json()),
        authedFetch('/api/wavve-si/school/subjects').then(r => r.json()),
      ])
      setClasses(c.classes || []); setSubjects(s.subjects || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [])

  async function createClass() {
    if (!cf.className) return
    setSaving(true)
    try { await authedFetch('/api/wavve-si/school/classes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cf) }); setCf({ className: '', classLevel: '', stream: '', classTeacherName: '', capacity: 0 }); setShowClassForm(false); await load() } catch {} finally { setSaving(false) }
  }

  async function createSubject() {
    if (!sf.subjectName) return
    setSaving(true)
    try { await authedFetch('/api/wavve-si/school/subjects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sf) }); setSf({ subjectName: '', subjectCode: '', department: '', classLevel: '' }); setShowSubjectForm(false); await load() } catch {} finally { setSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1"><h2 className="text-xl font-bold flex items-center gap-2"><BookOpen className="w-5 h-5 text-blue-500" /> Classes & Subjects</h2><p className="text-sm text-neutral-500 mt-1">Academic structure</p></div>
        <button onClick={load} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm flex items-center gap-2 disabled:opacity-50">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Refresh</button>
        <button onClick={() => setShowClassForm(true)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Class</button>
        <button onClick={() => setShowSubjectForm(true)} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Subject</button>
      </div>

      {showClassForm && <div className="mb-4 p-4 rounded-xl border border-blue-800/40 bg-blue-900/10">
        <p className="text-sm font-bold mb-2">New Class</p>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <input placeholder="Class name *" value={cf.className} onChange={e => setCf({...cf, className: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Level" value={cf.classLevel} onChange={e => setCf({...cf, classLevel: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Stream" value={cf.stream} onChange={e => setCf({...cf, stream: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Teacher" value={cf.classTeacherName} onChange={e => setCf({...cf, classTeacherName: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <button onClick={createClass} disabled={saving} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold disabled:opacity-50">Create</button>
        </div>
      </div>}

      {showSubjectForm && <div className="mb-4 p-4 rounded-xl border border-indigo-800/40 bg-indigo-900/10">
        <p className="text-sm font-bold mb-2">New Subject</p>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <input placeholder="Subject name *" value={sf.subjectName} onChange={e => setSf({...sf, subjectName: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Code" value={sf.subjectCode} onChange={e => setSf({...sf, subjectCode: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Department" value={sf.department} onChange={e => setSf({...sf, department: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <input placeholder="Class level" value={sf.classLevel} onChange={e => setSf({...sf, classLevel: e.target.value})} className="px-3 py-2 rounded-lg bg-white dark:bg-neutral-800 border text-sm" />
          <button onClick={createSubject} disabled={saving} className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-bold disabled:opacity-50">Create</button>
        </div>
      </div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-sm font-bold mb-3">Classes ({classes.length})</h3>
          {loading ? <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin inline-block text-blue-500" /></div> : classes.length === 0 ? <p className="text-xs text-neutral-500 p-4">No classes yet</p> : (
            <div className="space-y-2">{classes.map((c: any) => (
              <div key={c.id} className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                <div className="flex items-center justify-between"><p className="font-bold text-sm">{c.className}</p><span className="text-xs text-neutral-500">{c.classLevel || '—'}</span></div>
                <p className="text-xs text-neutral-500 mt-1">{c.studentCount || 0} students · {c.classTeacherName || 'No teacher'}</p>
              </div>
            ))}</div>
          )}
        </div>
        <div>
          <h3 className="text-sm font-bold mb-3">Subjects ({subjects.length})</h3>
          {loading ? <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin inline-block text-indigo-500" /></div> : subjects.length === 0 ? <p className="text-xs text-neutral-500 p-4">No subjects yet</p> : (
            <div className="space-y-1">{subjects.map((s: any) => (
              <div key={s.id} className="flex items-center justify-between p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                <div><p className="font-bold text-xs">{s.subjectName}</p>{s.subjectCode && <p className="text-[10px] text-neutral-500">{s.subjectCode}</p>}</div>
                {s.department && <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-900/20 text-indigo-400">{s.department}</span>}
              </div>
            ))}</div>
          )}
        </div>
      </div>
    </div>
  )
}