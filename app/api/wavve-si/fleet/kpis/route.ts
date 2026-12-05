export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const orgId = session.organizationId
    const [vehicles, shipments, routes, fuelThisMonth] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "FleetVehicle" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "FleetShipment" WHERE "organizationId" = $1 AND status IN ('PENDING','PICKED_UP','IN_TRANSIT')`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "FleetRoute" WHERE "organizationId" = $1 AND status = 'PLANNED'`, [orgId]),
      pool.query(`SELECT COALESCE(SUM("totalCost"), 0)::float AS c FROM "FleetFuelLog" WHERE "organizationId" = $1 AND "filledAt" > NOW() - INTERVAL '30 days'`, [orgId]),
    ])
    return NextResponse.json({
      activeVehicles: vehicles.rows[0].c,
      activeShipments: shipments.rows[0].c,
      plannedRoutes: routes.rows[0].c,
      fuelCost30d: fuelThisMonth.rows[0].c,
    })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}