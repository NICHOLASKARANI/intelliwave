export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [active, classesToday, checkinsToday, revenue, expiringSoon] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "GymMember" WHERE "organizationId"=$1 AND status='ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "GymClass" WHERE "organizationId"=$1 AND "startAt"::date=CURRENT_DATE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "GymAttendance" WHERE "organizationId"=$1 AND "checkInAt"::date=CURRENT_DATE`, [org]),
      pool.query(`SELECT COALESCE(SUM("priceKes"),0)::float AS total FROM "GymMembership" WHERE "organizationId"=$1 AND "paymentStatus"='PAID' AND "startAt" >= date_trunc('month', NOW())`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "GymMembership" WHERE "organizationId"=$1 AND status='ACTIVE' AND "endAt" < NOW() + INTERVAL '7 days'`, [org]),
    ])
    return NextResponse.json({
      activeMembers: active.rows[0].total,
      classesToday: classesToday.rows[0].total,
      checkinsToday: checkinsToday.rows[0].total,
      revenueMonthKes: revenue.rows[0].total,
      membershipsExpiringSoon: expiringSoon.rows[0].total,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}