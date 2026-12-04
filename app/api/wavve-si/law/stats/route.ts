export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [clients, matters, openMatters, tasksOpen, courtUpcoming, unbilled, billed, outstanding] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "LawClient" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "LawMatter" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "LawMatter" WHERE "organizationId"=$1 AND status='OPEN'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "LawTask" WHERE "organizationId"=$1 AND status<>'DONE' AND status<>'CANCELLED'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "LawCourtDate" WHERE "organizationId"=$1 AND "scheduledAt" >= NOW() AND status='SCHEDULED'`, [org]),
      pool.query(`SELECT COALESCE(SUM("amountKes"),0)::float AS total FROM "LawTimeEntry" WHERE "organizationId"=$1 AND invoiced=FALSE AND billable=TRUE`, [org]),
      pool.query(`SELECT COALESCE(SUM("amountKes"),0)::float AS total FROM "LawTimeEntry" WHERE "organizationId"=$1 AND "workedAt" >= date_trunc('month', NOW())`, [org]),
      pool.query(`SELECT COALESCE(SUM("totalKes"),0)::float AS total FROM "LawInvoice" WHERE "organizationId"=$1 AND status IN ('ISSUED','PARTIALLY_PAID','OVERDUE')`, [org]),
    ])
    return NextResponse.json({
      clients: clients.rows[0].total,
      matters: matters.rows[0].total,
      openMatters: openMatters.rows[0].total,
      tasksOpen: tasksOpen.rows[0].total,
      courtDatesUpcoming: courtUpcoming.rows[0].total,
      unbilledTimeKes: unbilled.rows[0].total,
      billedTimeThisMonthKes: billed.rows[0].total,
      outstandingInvoicesKes: outstanding.rows[0].total,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}