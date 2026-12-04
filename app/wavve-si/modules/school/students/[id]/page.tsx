'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertCircle, User, Phone, Mail, BookOpen, ClipboardList } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function StudentDetailPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    try { const res = await authedFetch('/api/wavve-si/school/students/' + params.id); if (!res.ok) throw new Error('Not found'); setData(await res.json()) } catch (e: any) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [params.id])

  if (loading) return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin inline-block text-purple-500" /></div>
  if (error || !data) return <div><div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error || 'Not found'}</div><Link href="/wavve-si/modules/school/students" className="inline-block mt-4 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-bold text-sm">Back</Link></div>

  const s = data.student
  return (
    <div>
      <div className="flex items-center gap-4 mb-6"><Link href="/wavve-si/modules/school/students" className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"><ArrowLeft className="w-5 h-5" /></Link><div className="flex-1"><h2 className="text-xl font-bold">{s.fullName}</h2><p className="text-sm text-neutral-500 mt-1">{s.admissionNumber} · {s.className || 'No class'}</p></div></div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <InfoCard icon={User} label="Gender" value={s.gender || '—'} />
        <InfoCard icon={Phone} label="Guardian Phone" value={s.guardianPhone || '—'} />
        <InfoCard icon={Mail} label="Guardian Email" value={s.guardianEmail || '—'} />
        <InfoCard icon={BookOpen} label="Class" value={s.className || '—'} />
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><ClipboardList className="w-4 h-4 text-purple-500" /> Exam Results ({data.results.length})</h3>
        {data.results.length === 0 ? <p className="text-xs text-neutral-500">No exam results yet</p> : (
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-neutral-500 border-b"><tr><th className="text-left py-2">Exam</th><th className="text-left py-2">Subject</th><th className="text-left py-2">Marks</th><th className="text-left py-2">Grade</th></tr></thead>
            <tbody>{data.results.map((r: any) => <tr key={r.id} className="border-b border-neutral-100 dark:border-neutral-800/50"><td className="py-2">{r.examName || '—'}</td><td className="py-2">{r.subjectName}</td><td className="py-2 font-mono">{r.marksObtained || '—'}/{r.totalMarks || '—'}</td><td className="py-2"><span className="px-2 py-0.5 rounded text-xs bg-purple-900/20 text-purple-400">{r.grade || '—'}</span></td></tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function InfoCard({ icon: Icon, label, value }: any) {
  return (
    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <div className="flex items-center gap-2 mb-1"><Icon className="w-4 h-4 text-purple-500" /><span className="text-xs uppercase text-neutral-500 font-bold">{label}</span></div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  )
}