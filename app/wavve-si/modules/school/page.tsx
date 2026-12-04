'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { GraduationCap, Users, BookOpen, ClipboardList, DollarSign } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function SchoolDashboard() {
  const [stats, setStats] = useState({ students: 0, classes: 0, subjects: 0, exams: 0, feeStructures: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authedFetch('/api/wavve-si/school/kpis').then(r => r.json()).then(setStats).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Students', value: stats.students, icon: Users, href: '/wavve-si/modules/school/students', color: 'text-purple-400' },
    { label: 'Classes', value: stats.classes, icon: BookOpen, href: '/wavve-si/modules/school/classes', color: 'text-blue-400' },
    { label: 'Subjects', value: stats.subjects, icon: BookOpen, href: '/wavve-si/modules/school/classes', color: 'text-indigo-400' },
    { label: 'Exams', value: stats.exams, icon: ClipboardList, href: '/wavve-si/modules/school/exams', color: 'text-amber-400' },
    { label: 'Fee Structures', value: stats.feeStructures, icon: DollarSign, href: '/wavve-si/modules/school/fees', color: 'text-emerald-400' },
  ]

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg transition-all">
              <Icon className={`w-6 h-6 ${c.color} mb-3`} />
              <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
              <div className="text-2xl font-bold font-mono">{loading ? '…' : c.value}</div>
            </Link>
          )
        })}
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><GraduationCap className="w-5 h-5 text-purple-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/wavve-si/modules/school/students/new" className="p-4 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:bg-purple-900/20 transition-colors">
            <div className="font-bold text-sm">Admit Student</div><div className="text-xs text-neutral-500 mt-1">Register new student</div>
          </Link>
          <Link href="/wavve-si/modules/school/classes/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Create Class</div><div className="text-xs text-neutral-500 mt-1">Add new class</div>
          </Link>
          <Link href="/wavve-si/modules/school/exams/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Schedule Exam</div><div className="text-xs text-neutral-500 mt-1">New exam</div>
          </Link>
          <Link href="/wavve-si/modules/school/fees/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Fee Structure</div><div className="text-xs text-neutral-500 mt-1">Set fees</div>
          </Link>
        </div>
      </div>
    </div>
  )
}