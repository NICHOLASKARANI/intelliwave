export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT r.*, (
        SELECT COUNT(*)::int FROM "wst_collection" c WHERE c."routeId" = r.id
      ) AS "collectionCount" FROM "wst_route" r
       WHERE r."organizationId" = $1 ORDER BY r.name`, [session.organizationId])
    return NextResponse.json({ routes: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { name, code, frequency, zone, driver, vehicleReg, notes } = b || {}
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "wst_route"
       (id, "organizationId", name, code, frequency, zone, driver, "vehicleReg", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, name, code || null, frequency || 'WEEKLY',
       zone || null, driver || null, vehicleReg || null, notes || null])
    return NextResponse.json({ route: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}