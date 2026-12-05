export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const orgId = session.organizationId
    const [bins, receipts, picks, dispatches] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "WhseBin" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "WhseReceipt" WHERE "organizationId" = $1 AND status IN ('PENDING','RECEIVING')`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "WhsePickList" WHERE "organizationId" = $1 AND status IN ('PENDING','IN_PROGRESS')`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "WhseDispatch" WHERE "organizationId" = $1 AND status IN ('PENDING','DISPATCHED','IN_TRANSIT')`, [orgId]),
    ])
    return NextResponse.json({
      bins: bins.rows[0].c,
      pendingReceipts: receipts.rows[0].c,
      activePicks: picks.rows[0].c,
      activeDispatches: dispatches.rows[0].c,
    })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}