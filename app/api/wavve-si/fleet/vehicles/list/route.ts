export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT id, "registrationNumber", make, model, status FROM "FleetVehicle"
       WHERE "organizationId" = $1 AND status = 'ACTIVE'
       ORDER BY "registrationNumber"`, [session.organizationId])
    return NextResponse.json({ vehicles: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}