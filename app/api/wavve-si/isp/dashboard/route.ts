export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = session.organizationId
    const [subs, plans, subscr, tick] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "isp_subscriber" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "isp_plan" WHERE "organizationId" = $1 AND "isActive" = TRUE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "isp_subscription" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "isp_ticket" WHERE "organizationId" = $1 AND status IN ('OPEN','IN_PROGRESS')`, [org]),
    ])
    return NextResponse.json({
      activeSubscribers: subs.rows[0].c,
      activePlans: plans.rows[0].c,
      activeSubscriptions: subscr.rows[0].c,
      openTickets: tick.rows[0].c,
    })
  } catch (e: any) {
    console.error('[isp dashboard]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}