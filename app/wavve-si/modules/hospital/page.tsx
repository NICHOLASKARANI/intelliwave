'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Stethoscope, Users, Calendar, FlaskConical, BedDouble } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function HospitalDashboard() {
  const [stats, setStats] = useState({ patients: 0, appointments: 0, labs: 0, admissions: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/hospital/patients?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/hospital/appointments').then(r => r.json()),
      authedFetch('/api/wavve-si/hospital/labs').then(r => r.json()),
      authedFetch('/api/wavve-si/hospital/admissions?status=ADMITTED').then(r => r.json()),
    ]).then(([p, a, l, ad]) => {
      setStats({
        patients: p.total || 0,
        appointments: (a.appointments || []).length,
        labs: (l.labOrders || []).length,
        admissions: (ad.admissions || []).length,
      })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Total Patients', value: stats.patients, icon: Users, href: '/wavve-si/modules/hospital/patients', color: 'text-rose-400' },
    { label: 'Appointments', value: stats.appointments, icon: Calendar, href: '/wavve-si/modules/hospital/appointments', color: 'text-blue-400' },
    { label: 'Lab Orders', value: stats.labs, icon: FlaskConical, href: '/wavve-si/modules/hospital/labs', color: 'text-amber-400' },
    { label: 'Active Admissions', value: stats.admissions, icon: BedDouble, href: '/wavve-si/modules/hospital/admissions', color: 'text-emerald-400' },
  ]

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Stethoscope className="w-5 h-5 text-rose-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/wavve-si/modules/hospital/patients/new" className="p-4 rounded-xl bg-rose-900/10 border border-rose-800/30 hover:bg-rose-900/20 transition-colors">
            <div className="font-bold text-sm">Register Patient</div>
            <div className="text-xs text-neutral-500 mt-1">New patient intake</div>
          </Link>
          <Link href="/wavve-si/modules/hospital/appointments/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Book Appointment</div>
            <div className="text-xs text-neutral-500 mt-1">Schedule a visit</div>
          </Link>
          <Link href="/wavve-si/modules/hospital/labs/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">Order Lab Test</div>
            <div className="text-xs text-neutral-500 mt-1">Create lab request</div>
          </Link>
          <Link href="/wavve-si/modules/hospital/admissions/new" className="p-4 rounded-xl bg-emerald-900/10 border border-emerald-800/30 hover:bg-emerald-900/20 transition-colors">
            <div className="font-bold text-sm">Admit Patient</div>
            <div className="text-xs text-neutral-500 mt-1">Assign to ward & bed</div>
          </Link>
        </div>
      </div>
    </div>
  )
}