export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [veh, active, resToday, resWeek, cust, revMonth] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "RentalVehicle" WHERE "organizationId"=$1 AND status<>'RETIRED'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "RentalVehicle" WHERE "organizationId"=$1 AND status='RENTED'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "RentalReservation" WHERE "organizationId"=$1 AND "startAt"::date=CURRENT_DATE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "RentalReservation" WHERE "organizationId"=$1 AND "startAt" >= date_trunc('week', NOW())`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "RentalCustomer" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COALESCE(SUM("totalKes"),0)::float AS total FROM "RentalReservation" WHERE "organizationId"=$1 AND status='RETURNED' AND "startAt" >= date_trunc('month', NOW())`, [org]),
    ])
    return NextResponse.json({
      vehicles: veh.rows[0].total,
      rented: active.rows[0].total,
      reservationsToday: resToday.rows[0].total,
      reservationsWeek: resWeek.rows[0].total,
      customers: cust.rows[0].total,
      revenueMonthKes: revMonth.rows[0].total,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}