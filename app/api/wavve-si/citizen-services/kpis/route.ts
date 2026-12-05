export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const orgId = session.organizationId
    const [pending, inReview, approved, overdue, total] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "SvcCase" WHERE "organizationId" = $1 AND status = 'PENDING'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SvcCase" WHERE "organizationId" = $1 AND status = 'IN_REVIEW'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SvcCase" WHERE "organizationId" = $1 AND status IN ('APPROVED','RESOLVED')`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SvcCase" WHERE "organizationId" = $1 AND "dueAt" < NOW() AND status NOT IN ('RESOLVED','CLOSED','CANCELLED')`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SvcCase" WHERE "organizationId" = $1`, [orgId]),
    ])
    return NextResponse.json({
      pending: pending.rows[0].c,
      inReview: inReview.rows[0].c,
      approved: approved.rows[0].c,
      overdue: overdue.rows[0].c,
      total: total.rows[0].c,
    })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}