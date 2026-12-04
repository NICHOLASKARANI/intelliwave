export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const orgId = session.organizationId
    const [props, listings, leases, pendingRent, maintOpen] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "PropProperty" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "PropListing" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "PropLease" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "PropRentPayment" WHERE "organizationId" = $1 AND status IN ('PENDING','PARTIAL')`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "PropMaintenanceRequest" WHERE "organizationId" = $1 AND status IN ('OPEN','ASSIGNED','IN_PROGRESS')`, [orgId]),
    ])
    return NextResponse.json({
      properties: props.rows[0].c,
      listings: listings.rows[0].c,
      activeLeases: leases.rows[0].c,
      pendingRent: pendingRent.rows[0].c,
      openMaintenance: maintOpen.rows[0].c,
    })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}