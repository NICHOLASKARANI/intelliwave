export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = session.organizationId
    const [events, registrations, revenue, upcoming] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "evt_event" WHERE "organizationId" = $1 AND status IN ('PLANNING','ACTIVE')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "evt_registration" WHERE "organizationId" = $1 AND status = 'CONFIRMED'`, [org]),
      pool.query(`SELECT COALESCE(SUM("totalAmount"),0)::float AS s FROM "evt_registration" WHERE "organizationId" = $1 AND "paymentStatus" = 'PAID'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "evt_event" WHERE "organizationId" = $1 AND "startDate" > NOW()`, [org]),
    ])
    return NextResponse.json({
      activeEvents: events.rows[0].c,
      totalRegistrations: registrations.rows[0].c,
      revenuePaid: revenue.rows[0].s,
      upcomingEvents: upcoming.rows[0].c,
    })
  } catch (e: any) {
    console.error('[events dashboard]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}