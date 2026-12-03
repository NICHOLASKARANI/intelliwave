'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookOpen, Library, ArrowLeftRight, Clock } from 'lucide-react'
import { authedFetch } from '@/lib/wavecore/csrf-client'

export default function LibraryDashboard() {
  const [stats, setStats] = useState({ books: 0, loans: 0, overdue: 0, reservations: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      authedFetch('/api/wavve-si/library/books?limit=1').then(r => r.json()),
      authedFetch('/api/wavve-si/library/loans?status=BORROWED').then(r => r.json()),
      authedFetch('/api/wavve-si/library/loans?status=OVERDUE').then(r => r.json()),
      authedFetch('/api/wavve-si/library/reservations?status=PENDING').then(r => r.json()),
    ]).then(([b, l, o, r]) => setStats({
      books: b.total || 0,
      loans: (l.loans || []).length,
      overdue: (o.loans || []).length,
      reservations: (r.reservations || []).length,
    })).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const cards = [
    { label: 'Catalogue', value: stats.books, icon: Library, href: '/wavve-si/modules/library/books', color: 'text-indigo-400' },
    { label: 'Active Loans', value: stats.loans, icon: ArrowLeftRight, href: '/wavve-si/modules/library/loans', color: 'text-blue-400' },
    { label: 'Overdue', value: stats.overdue, icon: Clock, href: '/wavve-si/modules/library/loans?status=OVERDUE', color: 'text-red-400' },
    { label: 'Reservations', value: stats.reservations, icon: Clock, href: '/wavve-si/modules/library/reservations', color: 'text-amber-400' },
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2"><BookOpen className="w-5 h-5 text-indigo-500" /> Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link href="/wavve-si/modules/library/books/new" className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-800/30 hover:bg-indigo-900/20 transition-colors">
            <div className="font-bold text-sm">Add Book</div><div className="text-xs text-neutral-500 mt-1">Expand the catalogue</div>
          </Link>
          <Link href="/wavve-si/modules/library/loans/new" className="p-4 rounded-xl bg-blue-900/10 border border-blue-800/30 hover:bg-blue-900/20 transition-colors">
            <div className="font-bold text-sm">Issue Loan</div><div className="text-xs text-neutral-500 mt-1">Check out a book</div>
          </Link>
          <Link href="/wavve-si/modules/library/reservations/new" className="p-4 rounded-xl bg-amber-900/10 border border-amber-800/30 hover:bg-amber-900/20 transition-colors">
            <div className="font-bold text-sm">New Reservation</div><div className="text-xs text-neutral-500 mt-1">Reserve a book</div>
          </Link>
        </div>
      </div>
    </div>
  )
}