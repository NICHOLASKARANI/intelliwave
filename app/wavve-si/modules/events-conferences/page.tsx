'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Calendar, Users, DollarSign, CalendarDays, Plus } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function EventsDashboard() {
  const [s, setS] = useState({ activeEvents: 0, totalRegistrations: 0, revenuePaid: 0, upcomingEvents: 0 })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    authedFetch('/api/wavve-si/events/dashboard').then(r => r.json()).then(j => setS(j)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const cards = [
    { label: 'Active Events', value: s.activeEvents, icon: Calendar, href: '/wavve-si/modules/events-conferences/events', color: 'text-rose-400' },
    { label: 'Registrations', value: s.totalRegistrations, icon: Users, href: '/wavve-si/modules/events-conferences/registrations', color: 'text-blue-400' },
    { label: 'Revenue Paid', value: 'KES ' + (s.revenuePaid || 0).toLocaleString(), icon: DollarSign, href: '/wavve-si/modules/events-conferences/registrations', color: 'text-green-400' },
    { label: 'Upcoming', value: s.upcomingEvents, icon: CalendarDays, href: '/wavve-si/modules/events-conferences/events', color: 'text-amber-400' },
  ]
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="block p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:shadow-lg">
              <Icon className={`w-6 h-6 ${c.color} mb-3`} />
              <div className="text-xs uppercase tracking-wider text-neutral-500 mb-1">{c.label}</div>
              <div className="text-2xl font-bold font-mono">{loading ? '...' : c.value}</div>
            </Link>
          )
        })}
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><Plus className="w-5 h-5 text-rose-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/events-conferences/events/new" className="p-4 rounded-xl bg-rose-900/10 border border-rose-800/30 hover:bg-rose-900/20">
            <div className="font-bold text-sm">Create Event</div>
            <div className="text-xs text-neutral-500 mt-1">Plan a new event</div>
          </Link>
          <Link href="/wavve-si/modules/events-conferences/registrations" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20">
            <div className="font-bold text-sm">Register Attendee</div>
            <div className="text-xs text-neutral-500 mt-1">Add a registration</div>
          </Link>
          <Link href="/wavve-si/modules/events-conferences/speakers" className="p-4 rounded-xl bg-purple-900/10 border border-purple-800/30 hover:bg-purple-900/20">
            <div className="font-bold text-sm">Add Speaker</div>
            <div className="text-xs text-neutral-500 mt-1">Register a presenter</div>
          </Link>
        </div>
      </div>
    </div>
  )
}