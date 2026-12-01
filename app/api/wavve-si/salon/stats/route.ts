export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [today, week, clients, services, staff, revenue] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "SalonAppointment" WHERE "organizationId"=$1 AND "startAt"::date = CURRENT_DATE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "SalonAppointment" WHERE "organizationId"=$1 AND "startAt" >= date_trunc('week', NOW())`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "SalonClient" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "SalonService" WHERE "organizationId"=$1 AND "isActive"=TRUE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "SalonStaff" WHERE "organizationId"=$1 AND "isActive"=TRUE`, [org]),
      pool.query(`SELECT COALESCE(SUM("priceKes"),0)::float AS total FROM "SalonAppointment" WHERE "organizationId"=$1 AND status='COMPLETED' AND "startAt" >= date_trunc('month', NOW())`, [org]),
    ])
    return NextResponse.json({
      appointmentsToday: today.rows[0].total,
      appointmentsWeek: week.rows[0].total,
      clients: clients.rows[0].total,
      activeServices: services.rows[0].total,
      activeStaff: staff.rows[0].total,
      revenueMonthKes: revenue.rows[0].total,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}